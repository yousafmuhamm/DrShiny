-- Editable services and add-ons config for the admin Pricing screen.

create table if not exists public.pricing_config (
  id         text primary key,
  config     jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

alter table public.pricing_config enable row level security;
