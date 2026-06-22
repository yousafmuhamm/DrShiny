-- Dr. Shiny — Square hosted payment links.
-- Run in the Supabase SQL editor AFTER 0002_admin_crm.sql.
--
-- Adds the columns that tie one of our invoices to a Square payment link /
-- order / payment. Payment confirmation arrives via the Square webhook
-- (/api/square/webhook), which looks the invoice up by square_order_id and
-- records the payment keyed on square_payment_id.

alter table public.invoices
  add column if not exists square_payment_link_id  text,
  add column if not exists square_payment_link_url text,
  add column if not exists square_order_id          text,
  add column if not exists square_payment_id        text;

-- Look up the invoice from a webhook by its Square order id.
create index if not exists invoices_square_order_idx
  on public.invoices (square_order_id);

-- A given Square payment can only be applied to one invoice once. The unique
-- index makes the webhook idempotent against Square's at-least-once retries
-- (the second delivery hits the conflict and is ignored).
create unique index if not exists invoices_square_payment_uniq
  on public.invoices (square_payment_id)
  where square_payment_id is not null;
