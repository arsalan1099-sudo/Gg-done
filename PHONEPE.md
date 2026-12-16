# Go Bharat • PhonePe Standard Checkout

The customer checkout supports one shop with database-backed products. Coupon discounts, seat selections, multi-shop baskets and existing-order payments stay on the other methods. The server uses catalogue prices and the cart's whole-rupee rounding. Delivery pricing follows the app's supplied PIN and fallback. Verify address and delivery policy before rollout.

## Activation

1. Apply the nullable JSONB column from shared/schema.ts with the existing reviewed Drizzle deployment. Equivalent additive SQL is shown below. Deploy server and web together, then rebuild native apps. Drain any legacy v1 attempts before switching.
2. Use a separate test database and a public HTTPS test server with NODE_ENV=development and PHONEPE_ENV=sandbox. Sandbox is blocked in production. Set APP_PUBLIC_URL to the checkout origin (Render can supply RENDER_EXTERNAL_URL).
3. In server-only environment settings set PHONEPE_CLIENT_ID, PHONEPE_CLIENT_VERSION and PHONEPE_CLIENT_SECRET from the Go Bharat merchant account. Set PHONEPE_WEBHOOK_USER and PHONEPE_WEBHOOK_PASSWORD to the credentials configured for the webhook. Keep secrets out of Expo public variables and source.
4. Subscribe to checkout.order.completed and checkout.order.failed at the HTTPS server origin plus /api/payments/phonepe-callback. Production target is https://go-bharat.onrender.com/api/payments/phonepe-callback. The callback triggers a status lookup. Only a matching provider order ID and amount can complete the transaction.
5. Run the fixtures with Node 24 using node --test server/__tests__/phonepe.test.mjs. Test browser return, Android app resume, close-before-return, delayed callback, replay, cancellation and amount mismatch in UAT. Confirm exactly one order, vendor visibility, delivery assignment and notification behavior. The server-created order skips the old client-side assignment and notification flow. Review handling of abandoned draft data and pending payments if webhook delivery fails.
6. After UAT and merchant approval, set PHONEPE_ENV=production with production credentials and the production webhook. GET /api/payments/phonepe-config reports configuration presence only. Reconcile the first authorized payment against the dashboard. This change does not implement refunds, split payouts or subscriptions.

~~~sql
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS phonepe_draft jsonb;
~~~
