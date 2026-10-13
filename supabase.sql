-- LSMA Digital Slam Book — Supabase schema
-- Paste this into Supabase Dashboard → SQL Editor → New query → Run.
-- No public (anon) access: only the Vercel API (service_role key) reads/writes.

create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  answers jsonb not null
);

create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  award text not null default '',
  nominee text not null default ''
);

alter table entries enable row level security;
alter table votes enable row level security;
-- (No policies = anon key gets nothing. The service_role key bypasses RLS.)
