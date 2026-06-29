-- Add explicit manual reconciliation methods for Square gift cards and vouchers.

alter table public.payments
  drop constraint if exists payments_method_check;

alter table public.payments
  add constraint payments_method_check
  check (method in ('cash', 'etransfer', 'card', 'gift_card', 'voucher', 'other'));
