-- SKSSF ATHIPPALY UNIT – One Year Kuri
-- Supabase Persistent Database Schema
-- Already applied to project dxgmoaejogyayoablsuw via migration 20261211162411_init_kuri_store.

CREATE TABLE IF NOT EXISTS public.kuri_store (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.kuri_store ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.kuri_store FROM anon, authenticated;
GRANT ALL ON TABLE public.kuri_store TO service_role;

CREATE POLICY kuri_store_deny_client_access
  ON public.kuri_store
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);
