-- SKSSF ATHIPPALY UNIT – One Year Kuri
-- Supabase Persistent Database Schema
-- Run in Supabase Dashboard -> SQL Editor, or push via `supabase db push`.

CREATE TABLE IF NOT EXISTS public.kuri_store (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.kuri_store ENABLE ROW LEVEL SECURITY;

-- Prevent direct public / sb_publishable access to member phones, payment notes, and admin hashes.
-- The Vercel backend accesses this table using SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY.
REVOKE ALL ON TABLE public.kuri_store FROM anon, authenticated;
GRANT ALL ON TABLE public.kuri_store TO service_role;
