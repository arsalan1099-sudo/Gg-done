import type { Express } from "express";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { transactions, products, vendors, orders, orderItems } from "@shared/schema";
import { db } from "./db";
import { requireAuth } from "./auth";
import { config, startPayment, validWebhook, paymentStatus, deliveryFee } from "./phonePeClient";

const customer = (req: any): string => req.user.id || req.user.phone?.replace(/\D/g, "").slice(-10) || "";
const key = (id: string) => and(eq(transactions.id, id), eq(transactions.method, "phonepe"));

async function reconcile(id: string, owner?: string) {
  if (!/^GB[0-9a-f]{32}$/.test(id)) return;
  const [tx] = await db.select().from(transactions).where(key(id));
  const draft = tx?.phonepeDraft;
  if (!draft || (owner !== undefined && (!owner || owner !== draft.order.customerId))) return;
  let status = tx.status;
  if (status === "pending" && tx.gatewayTransactionId) {
    const next = await paymentStatus(id, tx.gatewayTransactionId, Math.round(tx.amount * 100));
    if (next !== "pending") {
      status = await db.transaction(async (sql) => {
        // A callback and app poll can arrive together. Only the winning update inserts an order.
        const [changed] = await sql.update(transactions).set({ status: next })
          .where(and(key(id), eq(transactions.status, "pending"))).returning({ id: transactions.id });
        if (!changed) {
          const [current] = await sql.select().from(transactions).where(key(id));
          return current.status;
        }
        if (next === "completed") {
          await sql.insert(orders).values(draft.order);
          await sql.insert(orderItems).values(draft.items);
        }
        return next;
      });
    }
  }
  if (status !== "completed") return { status };
  const [order] = await db.select().from(orders).where(eq(orders.id, draft.order.id));
  return { status: "paid", order: { ...order, items: draft.items } };
}

export function registerPhonePe(app: Express) {
  const prefix = "/api/payments/phonepe-";
  app.get(prefix + "config", (_req, res) => { res.json({ enabled: !!config() }); });
  app.post(prefix + "initiate", requireAuth, async (req, res) => {
    try {
      if (!config()) return res.status(503).json({ error: "PhonePe unavailable" });
      const customerId = customer(req);
      const { items, address, speed, note, pin, amount, web } = req.body || {};
      if (!customerId || typeof address !== "string" || !address.trim() || address.length > 1000 ||
          !["express", "standard", "scheduled"].includes(speed) || typeof pin !== "string" ||
          !Array.isArray(items) || !items.length || items.length > 100 ||
          items.some(i => typeof i?.id !== "string" || !Number.isSafeInteger(i.quantity) || i.quantity < 1 || i.quantity > 999))
        return res.status(400).json({ error: "Check cart and delivery details" });

      const catalog = await db.select({ id: products.id, name: products.name, price: products.price, vendor: products.vendorId })
        .from(products).where(and(inArray(products.id, items.map(i => i.id)), eq(products.isAvailable, true)));
      if (!catalog.length || catalog.length !== items.length || catalog.some(p => p.vendor !== catalog[0].vendor || !(p.price >= 0)))
        return res.status(409).json({ error: "Refresh cart and check product availability" });
      const [vendor] = await db.select({ id: vendors.id, name: vendors.name, category: vendors.categoryId, pin: vendors.pinCode })
        .from(vendors).where(and(eq(vendors.id, catalog[0].vendor), eq(vendors.isOpen, true)));
      if (!vendor) return res.status(409).json({ error: "Shop unavailable" });
      const id = "GB" + randomBytes(16).toString("hex");
      const orderId = "ORDPP" + randomBytes(12).toString("hex");
      const lines = catalog.map(p => ({
        id: randomUUID(), orderId, productId: p.id, productName: p.name, price: p.price,
        quantity: items.find(i => i.id === p.id).quantity as number,
      }));
      const subtotal = lines.reduce((sum, i) => sum + i.quantity * i.price, 0);
      const total = Math.round(subtotal + deliveryFee(pin, vendor.pin || "", vendor.category, speed));
      if (amount !== total || !Number.isSafeInteger(total * 100) || total < 1)
        return res.status(409).json({ error: "Cart total changed or discount unavailable. Review cart before paying." });
      const order = {
        id: orderId, customerId, customerName: String((req as any).user.name || req.body.customerName || "Customer").slice(0, 150),
        vendorId: vendor.id, vendorName: vendor.name, vendorCategoryId: vendor.category,
        deliveryAddress: address, deliverySpeed: speed, deliveryNote: String(note || "").slice(0, 1000),
        deliveryOTP: String(randomInt(1000, 10000)), totalAmount: total,
        status: "PENDING", paymentMethod: "ONLINE", paymentStatus: "PAID",
      };
      const result = await startPayment(id, total * 100, web === true);
      await db.insert(transactions).values({
        id, orderId, amount: total, status: "pending", method: "phonepe",
        gatewayTransactionId: result.orderId, phonepeDraft: { order, items: lines },
      });
      res.json({ transactionId: id, redirectUrl: result.redirectUrl });
    } catch { res.status(502).json({ error: "Could not start PhonePe checkout" }); }
  });

  app.get(prefix + "status/:transactionId", requireAuth, async (req, res) => {
    try {
      const result = await reconcile(String(req.params.transactionId), customer(req));
      if (!result) return res.sendStatus(404);
      res.set("Cache-Control", "no-store").json(result);
    } catch { res.status(503).json({ error: "Payment verification unavailable" }); }
  });
  app.get(prefix + "return", (_req, res) => {
    res.type("text").send("Close this tab and return to Go Bharat to check payment status.");
  });
  app.post(prefix + "callback", async (req, res) => {
    if (!validWebhook(req.get("authorization"))) return res.sendStatus(401);
    const id = req.body?.payload?.merchantOrderId;
    if (typeof id !== "string") return res.sendStatus(400);
    try {
      const result = await reconcile(id);
      res.sendStatus(!result ? 404 : result.status === "pending" ? 503 : 200);
    } catch { res.sendStatus(503); }
  });
}
