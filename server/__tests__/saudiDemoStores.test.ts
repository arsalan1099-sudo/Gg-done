import {test} from "node:test";
import {strict as assert} from "node:assert";
import {demoStores,filterDemoStores} from "../../lib/saudiDemoStores";
test("demo catalogs are local, fictional and contain unique demo-only identifiers",()=>{
 assert.equal(demoStores.length,6);
 const items=demoStores.flatMap(s=>s.products);
 assert.equal(items.length,18);
 assert.equal(new Set(items.map(p=>p.id)).size,items.length);
 assert.equal(new Set(demoStores.map(s=>s.id)).size,demoStores.length);
 for(const s of demoStores){assert.match(s.id,/^demo-/);assert.ok(s.en&&s.ar&&s.city&&s.cityAr);}
 for(const p of items){assert.match(p.id,/^demo-/);assert.ok(p.en&&p.ar&&p.emoji);assert.ok(Number.isInteger(p.priceHalalas)&&p.priceHalalas>0);}
});
test("demo stores support city and bilingual product/store search",()=>{
 assert.equal(filterDemoStores("All","").length,6);
 assert.deepEqual(filterDemoStores("Riyadh","").map(s=>s.id),["demo-riyadh-grocery"]);
 assert.equal(filterDemoStores("All","shawarma")[0]?.city,"Makkah");
 assert.equal(filterDemoStores("All","عباية")[0]?.city,"Jeddah");
 assert.equal(filterDemoStores("Riyadh","shawarma").length,0);
 assert.equal(filterDemoStores("Tabuk","").length,0);
});
