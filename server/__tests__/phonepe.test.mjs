// Run with Node 24+. Exercise the actual route handlers with in-memory tables and HTTP fixtures.
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";
import { config, validWebhook, deliveryFee } from "../phonePeClient.ts";

Object.assign(process.env, {
  APP_PUBLIC_URL: "https://test.example", NODE_ENV: "test", PHONEPE_ENV: "sandbox",
  PHONEPE_CLIENT_ID: "test", PHONEPE_CLIENT_VERSION: "1", PHONEPE_CLIENT_SECRET: "fixture",
  PHONEPE_WEBHOOK_USER: "user", PHONEPE_WEBHOOK_PASSWORD: "fixture",
});
const signature = createHash("sha256").update("user:fixture").digest("hex");
const rows = { products: [{id:"p", vendor:"v", name:"bag", price:100}], vendors: [{id:"v",category:"1",name:"Shop",pin:"423203"}], transactions:[], orders:[], orderItems:[] };
globalThis.fixtureDb = {
  select: () => ({ from: t => ({ where: pred => rows[t.name].filter(pred) }) }),
  insert: t => ({ values: data => rows[t.name].push(...[data].flat()) }),
  update: t => ({ set: patch => ({ where: pred => ({ returning: () => rows[t.name].filter(pred).map(x => Object.assign(x,patch)) }) }) }),
  transaction: fn => fn(globalThis.fixtureDb),
};
const mocks = {
  "./db": "export const db = globalThis.fixtureDb",
  "./auth": "export const requireAuth = () => {}",
  "@shared/schema": Object.keys(rows).map(t => "export const "+t+"={name:'"+t+"',id:'id',method:'method',status:'status',isOpen:'open',isAvailable:'available'}").join(";"),
  "drizzle-orm": "export const eq=(k,v)=>r=>k==='available'||k==='open'||r[k]===v, inArray=(k,v)=>r=>v.includes(r[k]), and=(...ps)=>r=>ps.every(p=>p(r))",
};
const hooks = registerHooks({resolve(id, ctx, next) {
  if (Object.hasOwn(mocks,id)) return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent(mocks[id])};
  return next(id === "./phonePeClient" ? id+".ts" : id,ctx);
}});
const { registerPhonePe } = await import("../phonePeRoutes.ts");
hooks.deregister();
const routes = {};
const add = (path,...handlers) => routes[path.split("phonepe-")[1]] = handlers.at(-1);
registerPhonePe({get:add,post:add});
const checkout = {address:"Test",pin:"423203",speed:"standard",amount:240,items:[{id:"p",quantity:2}],web:true};
let gateway, sent;
globalThis.fetch = async (url,options) => {
  assert.ok(url.startsWith("https://api-preprod.phonepe.com/apis/pg-sandbox/"));
  if (url.endsWith("/v1/oauth/token")) {
    assert.equal(options.body.get("grant_type"),"client_credentials");
    return Response.json({access_token:"fixture"});
  }
  assert.equal(options.headers.Authorization,"O-Bearer fixture");
  if (url.endsWith("/checkout/v2/pay")) {
    sent = JSON.parse(options.body);
    return Response.json({orderId:"gateway-"+sent.merchantOrderId, redirectUrl:"https://mercury.phonepe.com/checkout"});
  }
  assert.ok(url.endsWith("/checkout/v2/order/"+sent.merchantOrderId+"/status"));
  return Response.json(gateway);
};
async function call(route, body, id, owner="buyer", header=signature) {
  const res = { code:200, status(code){this.code=code;return this}, sendStatus(code){this.code=code}, set(){return this}, json(data){this.data=data} };
  await routes[route]({user:{id:owner},body,params:{transactionId:id},get:()=>header},res);
  return res;
}
const check = (id,owner) => call("status/:transactionId",{},id,owner);
const callback = (id,header) => call("callback",{payload:{merchantOrderId:id,state:"COMPLETED"}},id,"",header);
async function start() {
  const {data} = await call("initiate",checkout);
  const id = data.transactionId;
  assert.equal(sent.amount,24000);
  assert.equal(sent.paymentFlow.merchantUrls.redirectUrl,"https://test.example/payment?phonepe_transaction_id="+id);
  gateway = {orderId:"gateway-"+id,state:"COMPLETED",amount:24000};
  return id;
}
test("sandbox cannot fulfill production orders",()=>{
  process.env.NODE_ENV="production";assert.equal(config(),undefined);process.env.NODE_ENV="test";
});
test("callback authentication",()=>{assert.ok(validWebhook(signature));assert.ok(!validWebhook(""));});
test("delivery fees",()=>assert.deepEqual(["423203","423204","429999","123456"].map(p=>deliveryFee(p,"423203","1","standard")),[40,60,100,150]));
test("reject a client price override",async()=>assert.equal((await call("initiate",{...checkout,amount:1})).code,409));
test("reject invalid quantities",async()=>assert.equal((await call("initiate",{...checkout,items:[{id:"p",quantity:-1}]})).code,400));
test("owner check, callback rejection and pending verification",async()=>{
  const id=await start();
  assert.equal((await check(id,"other")).code,404);
  assert.equal((await callback(id,"invalid")).code,401);
  gateway.state="PENDING";
  assert.equal((await callback(id)).code,503);
  assert.equal((await check(id)).data.status,"pending");
  assert.equal(rows.orders.length,0);
});
test("amount and gateway reference must match",async()=>{
  const id=await start();gateway.amount=1;assert.equal((await check(id)).code,503);
  gateway.amount=24000;gateway.orderId="other";assert.equal((await callback(id)).code,503);
  assert.equal(rows.orders.length,0);
});
test("failed payment never creates an order",async()=>{
  const id=await start();gateway.state="FAILED";assert.equal((await check(id)).data.status,"failed");
  assert.equal(rows.orders.length,0);
});
test("webhook without a browser return, then repeated callback and app poll",async()=>{
  const id=await start();assert.equal((await callback(id)).code,200);
  assert.equal(rows.orders.length,1);assert.equal((await callback(id)).code,200);
  const {data}=await check(id);assert.equal(data.status,"paid");
  assert.equal(data.order.id,rows.transactions.at(-1).orderId);
  assert.equal(rows.orders.length,1);assert.equal(rows.orderItems.length,1);
});
