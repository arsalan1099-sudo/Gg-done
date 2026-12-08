-- Reproduce the server-only RLS policy on isolated Go Saudi schema 7.
-- This is security hardening only; the application schema version remains 7.
-- Run as a migration owner, not the restricted application login.
BEGIN;
SELECT pg_advisory_xact_lock(92370421001);
DO $guard$
DECLARE
  t text;
  r text;
  expected constant text[] := ARRAY['saudi_market_metadata', 'seller_enquiries', 'saudi_seller_review_events', 'saudi_vendor_accounts', 'saudi_vendor_invites', 'saudi_vendor_sessions', 'saudi_vendor_draft_products', 'saudi_vendor_data_requests', 'saudi_catalog_submissions', 'saudi_customer_accounts', 'saudi_customer_sessions', 'saudi_orders', 'saudi_order_lines', 'saudi_booking_requests', 'saudi_moyasar_webhook_events', 'saudi_city_franchises', 'saudi_franchise_team', 'saudi_delivery_requests', 'saudi_delivery_push_identity', 'saudi_membership_receipts', 'saudi_vendor_invoices'];
BEGIN
  IF (SELECT count(*) FROM public.saudi_market_metadata) <> 1 OR NOT EXISTS (
    SELECT 1 FROM public.saudi_market_metadata WHERE market='go-saudi' AND schema_version=7
  ) THEN RAISE EXCEPTION 'Saudi security migration requires isolated schema 7'; END IF;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND NOT (tablename=ANY(expected))) THEN
    RAISE EXCEPTION 'Unexpected public tables in Saudi database';
  END IF;
  FOREACH t IN ARRAY expected LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC',t);
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r) THEN
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %I',t,r);
        IF has_table_privilege(r,format('public.%I',t),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') THEN
          RAISE EXCEPTION 'Unexpected inherited client table grant';
        END IF;
      END IF;
    END LOOP;
    -- Generic PostgreSQL CI may not have the provisioned scoped role.
    -- Never create a login/password or grant bypass-RLS in this migration.
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='go_saudi_app') THEN
      EXECUTE format('DROP POLICY IF EXISTS saudi_backend_read ON public.%I',t);
      EXECUTE format('DROP POLICY IF EXISTS saudi_backend_all ON public.%I',t);
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM go_saudi_app',t);
      IF t='saudi_market_metadata' THEN
        EXECUTE format('GRANT SELECT ON TABLE public.%I TO go_saudi_app',t);
        EXECUTE format('CREATE POLICY saudi_backend_read ON public.%I FOR SELECT TO go_saudi_app USING (true)',t);
      ELSE
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO go_saudi_app',t);
        EXECUTE format('CREATE POLICY saudi_backend_all ON public.%I FOR ALL TO go_saudi_app USING (true) WITH CHECK (true)',t);
      END IF;
    END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='public' AND tablename=ANY(expected) AND NOT rowsecurity) THEN
    RAISE EXCEPTION 'Saudi RLS verification failed';
  END IF;
END $guard$;
COMMIT;
