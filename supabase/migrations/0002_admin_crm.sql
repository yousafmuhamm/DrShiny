-- Dr. Shiny — Admin CRM portal schema.
-- Run this in the Supabase SQL editor AFTER 0001_bookings.sql.
--
-- Adds: booking approval workflow (pending/declined), customer profiles,
-- invoices + payments, blocked-off time, and an admin allow-list.

-- ── 1. Bookings: approval workflow ──────────────────────────────────────────

-- New statuses: pending (awaiting admin review), confirmed, declined, cancelled.
alter table public.bookings
  drop constraint if exists bookings_status_check;
alter table public.bookings
  drop constraint if exists bookings_status_check1;

-- Public requests now default to 'pending'. Admin-created bookings pass
-- 'confirmed' explicitly.
alter table public.bookings
  alter column status set default 'pending';

alter table public.bookings
  add constraint bookings_status_check
  check (status in ('pending', 'confirmed', 'declined', 'cancelled'));

-- Review metadata.
alter table public.bookings add column if not exists reviewed_at   timestamptz;
alter table public.bookings add column if not exists reviewed_by   uuid;
alter table public.bookings add column if not exists decline_reason text;
alter table public.bookings add column if not exists source        text not null default 'web'
  check (source in ('web', 'admin'));
alter table public.bookings add column if not exists customer_id   uuid;

-- A pending request must hold the slot too, so two customers can't request the
-- same time. Rebuild the overlap guard to cover pending + confirmed.
alter table public.bookings
  drop constraint if exists bookings_no_overlap;
alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status in ('pending', 'confirmed'));

-- ── 2. Customers (CRM profile, keyed by lowercased email) ───────────────────

create table if not exists public.customers (
  id                  uuid primary key default gen_random_uuid(),
  created_at          timestamptz not null default now(),
  email               text not null unique,
  name                text,
  phone               text,
  notes               text,
  tags                text[] not null default '{}',
  total_bookings      integer not null default 0,
  lifetime_spend_cents integer not null default 0
);

alter table public.bookings
  drop constraint if exists bookings_customer_fk;
alter table public.bookings
  add constraint bookings_customer_fk
  foreign key (customer_id) references public.customers(id) on delete set null;

-- ── 3. Invoices, line items, payments ───────────────────────────────────────

create table if not exists public.invoices (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  booking_id       uuid references public.bookings(id) on delete set null,
  customer_id      uuid references public.customers(id) on delete set null,
  number           text unique,
  status           text not null default 'draft'
                     check (status in ('draft', 'sent', 'paid', 'void')),
  subtotal_cents   integer not null default 0,
  tax_cents        integer not null default 0,
  total_cents      integer not null default 0,
  amount_paid_cents integer not null default 0,
  currency         text not null default 'CAD',
  issued_at        timestamptz,
  due_at           timestamptz,
  paid_at          timestamptz,
  notes            text
);

create index if not exists invoices_customer_idx on public.invoices (customer_id);
create index if not exists invoices_booking_idx  on public.invoices (booking_id);

create table if not exists public.invoice_line_items (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references public.invoices(id) on delete cascade,
  description  text not null,
  quantity     integer not null default 1,
  unit_cents   integer not null default 0,
  amount_cents integer not null default 0
);

create index if not exists invoice_line_items_invoice_idx
  on public.invoice_line_items (invoice_id);

create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid not null references public.invoices(id) on delete cascade,
  amount_cents integer not null,
  method      text not null check (method in ('cash', 'etransfer', 'card', 'other')),
  received_at timestamptz not null default now(),
  note        text
);

create index if not exists payments_invoice_idx on public.payments (invoice_id);

-- ── 4. Blocked time (day-off / breaks) ──────────────────────────────────────

create table if not exists public.blocked_times (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  start_at   timestamptz not null,
  end_at     timestamptz not null,
  reason     text,
  created_by uuid,
  constraint blocked_times_end_after_start check (end_at > start_at)
);

create index if not exists blocked_times_start_idx on public.blocked_times (start_at);

-- ── 5. Admin allow-list ─────────────────────────────────────────────────────
-- Only user_ids listed here may use the portal. Created via the Supabase
-- dashboard (Authentication → Users), then inserted here.

create table if not exists public.admin_users (
  user_id    uuid primary key,
  email      text,
  role       text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);

-- ── 6. RLS ──────────────────────────────────────────────────────────────────
-- The admin API uses the service-role key (bypasses RLS). We enable RLS with no
-- public policies so the anon/publishable key can't read or write this data.

alter table public.customers          enable row level security;
alter table public.invoices           enable row level security;
alter table public.invoice_line_items enable row level security;
alter table public.payments           enable row level security;
alter table public.blocked_times      enable row level security;
alter table public.admin_users        enable row level security;

-- ── Seeding the first admin (run manually after creating the auth user) ──────
-- 1. Supabase dashboard → Authentication → Users → "Add user" (email + password).
-- 2. Copy that user's UUID, then run:
--    insert into public.admin_users (user_id, email, role)
--    values ('<auth-user-uuid>', 'you@example.com', 'owner');
