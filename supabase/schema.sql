-- Run in the Supabase SQL editor. Safe to run more than once.
-- RLS is on with no policies: only the server (service-role key) can read or write.

create table if not exists public.orders (
  id             uuid primary key,
  version        integer not null default 0,
  importer_email text not null,
  status         text not null,
  supplier_token text not null unique,
  payment_ref    text unique,
  data           jsonb not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists orders_importer_idx on public.orders (importer_email, created_at desc);
create index if not exists orders_status_idx on public.orders (status);
alter table public.orders enable row level security;

create table if not exists public.waitlist (
  email       text primary key,
  name        text,
  source      text,
  code        text,
  referred_by text,
  created_at  timestamptz not null default now()
);

create unique index if not exists waitlist_code_key on public.waitlist (code) where code is not null;
alter table public.waitlist enable row level security;
