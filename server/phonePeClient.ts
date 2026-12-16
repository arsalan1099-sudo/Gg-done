import { createHash, timingSafeEqual } from "node:crypto";

export function config() {
  const { PHONEPE_ENV: mode, PHONEPE_CLIENT_ID: client_id, PHONEPE_CLIENT_SECRET: client_secret,
    PHONEPE_CLIENT_VERSION: client_version, PHONEPE_WEBHOOK_USER: user, PHONEPE_WEBHOOK_PASSWORD: password } = process.env;
  const origin = process.env.APP_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL;
  if (!origin || !/^https:\/\/[a-z0-9.-]+\/?$/i.test(origin) || !client_id || !client_secret ||
      !client_version || !/^\d+$/.test(client_version) || !user || !password ||
      !["sandbox", "production"].includes(mode || "")) return;
  const live = mode === "production";
  if (!live && process.env.NODE_ENV === "production") return;
  const sandbox = "https://api-preprod.phonepe.com/apis/pg-sandbox";
  return {
    origin: new URL(origin).origin, user, password,
    credentials: { client_id, client_secret, client_version, grant_type: "client_credentials" },
    auth: (live ? "https://api.phonepe.com/apis/identity-manager" : sandbox) + "/v1/oauth/token",
    base: (live ? "https://api.phonepe.com/apis/pg" : sandbox) + "/checkout/v2",
  };
}

export function validWebhook(header = "") {
  const c = config();
  if (!c || !/^[a-f0-9]{64}$/i.test(header)) return false;
  const digest = createHash("sha256").update(c.user + ":" + c.password).digest();
  return timingSafeEqual(digest, Buffer.from(header, "hex"));
}

async function request(url: string, init: RequestInit) {
  const response = await fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("PhonePe request failed");
  return await response.json() as Record<string, unknown>;
}

let token: { auth: string; client: string; value: string; expires: number } | undefined;
async function gateway(path: string, body?: object) {
  const c = config();
  if (!c) throw new Error("PhonePe disabled");
  if (!token || token.auth !== c.auth || token.client !== c.credentials.client_id || token.expires <= Date.now() + 60000) {
    const data = await request(c.auth, { method: "POST", body: new URLSearchParams(c.credentials) });
    if (typeof data.access_token !== "string" || !data.access_token) throw new Error("Missing token");
    token = { auth: c.auth, client: c.credentials.client_id, value: data.access_token, expires: Number(data.expires_at || 0) * 1000 };
  }
  try {
    return await request(c.base + path, {
      method: body ? "POST" : "GET", body: body && JSON.stringify(body),
      headers: { Authorization: "O-Bearer " + token.value, "Content-Type": "application/json" },
    });
  } catch (err) {
    token = undefined;
    throw err;
  }
}

export async function startPayment(merchantOrderId: string, amount: number, web: boolean) {
  const redirectUrl = config()!.origin + (web ? "/payment?phonepe_transaction_id=" + merchantOrderId
    : "/api/payments/phonepe-return");
  const data = await gateway("/pay", { merchantOrderId, amount, expireAfter: 1200,
    paymentFlow: { type: "PG_CHECKOUT", merchantUrls: { redirectUrl } } });
  if (typeof data.orderId !== "string" || !data.orderId || typeof data.redirectUrl !== "string" ||
      !/^https:\/\/([a-z0-9-]+\.)*phonepe\.com\//i.test(data.redirectUrl)) throw new Error("Invalid checkout");
  return { orderId: data.orderId, redirectUrl: data.redirectUrl };
}

export async function paymentStatus(id: string, expectedId: string, paise: number) {
  const data = await gateway("/order/" + encodeURIComponent(id) + "/status");
  if (data.orderId !== expectedId || !expectedId || data.amount !== paise ||
      (data.merchantOrderId !== undefined && data.merchantOrderId !== id)) throw new Error("Payment mismatch");
  return data.state === "COMPLETED" ? "completed" : data.state === "FAILED" ? "failed" : "pending";
}

export function deliveryFee(pin: string, vendorPin: string, category: string, speed: string) {
  if (["3", "4", "5"].includes(category)) return 0;
  const c = pin.replace(/\D/g, ""), v = vendorPin.replace(/\D/g, "");
  const fee = c.length < 6 || v.length < 6 || c === v ? 40 :
    c.slice(0, 4) === v.slice(0, 4) ? 60 : c.slice(0, 2) === v.slice(0, 2) ? 100 : 150;
  return fee + (speed === "express" ? 20 : 0);
}
