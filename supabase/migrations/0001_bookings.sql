-- Dr. Shiny — bookings table with atomic double-booking prevention.
-- Run this in the Supabase SQL editor (or via the Supabase CLI).

-- Required for the gist exclusion constraint over a timestamptz range.
create extension if not exists btree_gist;

create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  service_id       text not null,
  service_name     text not null,
  vehicle          text not null,
  addons           text[] not null default '{}',
  location_type    text not null check (location_type in ('mobile', 'dropoff')),
  start_at         timestamptz not null,
  end_at           timestamptz not null,
  duration_minutes integer not null,
  name             text not null,
  email            text not null,
  phone            text not null,
  address          text,
  notes            text,
  status           text not null default 'confirmed'
                     check (status in ('confirmed', 'cancelled')),
  constraint bookings_end_after_start check (end_at > start_at)
);

-- One job at a time: any two CONFIRMED bookings whose [start, end) ranges
-- overlap are rejected by the database (Postgres error code 23P01).
-- Future multi-crew: add `resource_id` and include `resource_id with =`.
alter table public.bookings
  drop constraint if exists bookings_no_overlap;
alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status = 'confirmed');

create index if not exists bookings_start_at_idx
  on public.bookings (start_at);

-- The booking API uses the service-role key, which bypasses RLS. We still
-- enable RLS so the anon/public key can't read or write customer data.
alter table public.bookings enable row level security;
