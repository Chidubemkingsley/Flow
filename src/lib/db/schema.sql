-- Run this in the Supabase SQL editor (or with your Postgres client).
-- Flow has no mock data: every screen reads and writes these tables.

create extension if not exists "pgcrypto";

create table if not exists bills (
  id uuid primary key default gen_random_uuid(),
  owner text not null,
  provider_ref text not null unique,
  country text not null,
  biller text not null,
  recipient text not null,
  local_amount numeric not null,
  fiat_currency text not null,
  usd_amount numeric not null,
  fee_usd numeric not null,
  solana_signature text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create index if not exists bills_owner_created on bills (owner, created_at desc);

create table if not exists receipts (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references bills(id) on delete cascade,
  owner text not null,
  pda text not null unique,
  signature text not null,
  created_at timestamptz not null default now()
);

create index if not exists receipts_owner_created on receipts (owner, created_at desc);

create table if not exists agent_settings (
  owner text primary key,
  paused boolean not null default false,
  whatsapp_enabled boolean not null default false,
  weekly_allowance_usd numeric not null default 50,
  updated_at timestamptz not null default now()
);

create table if not exists autopay_rules (
  id uuid primary key default gen_random_uuid(),
  owner text not null,
  label text not null,
  schedule text not null,
  country text not null,
  biller text not null,
  recipient text not null,
  local_amount numeric not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists autopay_owner on autopay_rules (owner);

create table if not exists credit_positions (
  id uuid primary key default gen_random_uuid(),
  owner text primary key,
  principal_usd numeric not null default 0,
  apr numeric not null default 0.12,
  opened_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists profiles (
  owner text primary key,
  full_name text not null,
  email text,
  phone text,
  country text,
  city text,
  preferred_currency text,
  notify_whatsapp boolean not null default false,
  notify_email boolean not null default true,
  updated_at timestamptz not null default now()
);

-- The countries and FX rates the app actually supports. Populate this from
-- your biller provider's live product/country catalogue. The landing page
-- counts rows here instead of claiming a number nobody configured.
create table if not exists supported_countries (
  code text primary key,
  name text not null,
  currency text not null,
  symbol text not null,
  per_usd numeric not null,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Seed values are a cached snapshot from open.er-api.com on 2026-11-28.
-- The app refreshes per_usd from the live FX API and writes updated_at.
insert into supported_countries (code, name, currency, symbol, per_usd) values
  ('NG', 'Nigeria', 'NGN', '₦', 1361.234515),
  ('KE', 'Kenya', 'KES', 'KSh', 130.208616),
  ('PH', 'Philippines', 'PHP', '₱', 63.781842),
  ('GH', 'Ghana', 'GHS', 'GH₵', 11.906523),
  ('ZA', 'South Africa', 'ZAR', 'R', 17.359648),
  ('IN', 'India', 'INR', '₹', 92.976116),
  ('MX', 'Mexico', 'MXN', 'MX$', 19.629132),
  ('AR', 'Argentina', 'ARS', 'AR$', 1600.8752),
  ('CL', 'Chile', 'CLP', 'CL$', 1040.340051),
  ('CO', 'Colombia', 'COP', 'COL$', 3574.92907),
  ('PE', 'Peru', 'PEN', 'S/', 3.463835),
  ('UY', 'Uruguay', 'UYU', '$U', 40.499668),
  ('BO', 'Bolivia', 'BOB', 'Bs.', 11.815672),
  ('PY', 'Paraguay', 'PYG', '₲', 6417.121486),
  ('VE', 'Venezuela', 'VES', 'Bs.', 928.5454),
  ('EC', 'Ecuador', 'USD', '$', 1),
  ('ID', 'Indonesia', 'IDR', 'Rp', 18322.056993),
  ('VN', 'Vietnam', 'VND', '₫', 25839.816504),
  ('TH', 'Thailand', 'THB', '฿', 33.951373),
  ('MY', 'Malaysia', 'MYR', 'RM', 4.121319),
  ('SG', 'Singapore', 'SGD', 'S$', 1.290402),
  ('PK', 'Pakistan', 'PKR', '₨', 276.617044),
  ('BD', 'Bangladesh', 'BDT', '৳', 125.353008),
  ('NP', 'Nepal', 'NPR', 'रू', 148.738667),
  ('LK', 'Sri Lanka', 'LKR', 'Rs', 332.495587),
  ('KR', 'South Korea', 'KRW', '₩', 1335.09144),
  ('JP', 'Japan', 'JPY', '¥', 159.521535),
  ('CN', 'China', 'CNY', '¥', 6.670928)
on conflict (code) do nothing;

-- Reliability score is derived from settled receipts, never hardcoded.
create or replace view reliability_scores as
select
  b.owner,
  count(r.id)::int as paid_bills,
  least(850, 300 + count(r.id) * 17)::int as score,
  least(850, 300 + count(r.id) * 17) / 4 as borrow_limit_usd
from bills b
left join receipts r on r.bill_id = b.id
where b.status = 'settled'
group by b.owner;
