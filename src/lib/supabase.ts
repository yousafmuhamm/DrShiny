/**
 * Server-only Supabase client. Never import this from a client component.
 *
 * Uses the service-role key so the booking API can insert rows that bypass
 * row-level security. When the env vars are missing, `supabaseConfigured` is
 * false and the booking API falls back to demo mode (no persistence).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
);

let cached: SupabaseClient | null = null;

/** Lazily construct the Supabase client. Throws if not configured. */
export function getSupabase(): SupabaseClient {
  if (!supabaseConfigured) {
    throw new Error(
      "Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)",
    );
  }
  if (!cached) {
    cached = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return cached;
}

export type BookingStatus = "pending" | "confirmed" | "declined" | "cancelled";

export type BookingRow = {
  id: string;
  created_at: string;
  service_id: string;
  service_name: string;
  vehicle: string;
  addons: string[];
  location_type: "mobile" | "dropoff";
  start_at: string;
  end_at: string;
  duration_minutes: number;
  name: string;
  email: string;
  phone: string;
  address: string | null;
  notes: string | null;
  status: BookingStatus;
  reviewed_at: string | null;
  reviewed_by: string | null;
  decline_reason: string | null;
  source: "web" | "admin";
  customer_id: string | null;
};

export type CustomerRow = {
  id: string;
  created_at: string;
  email: string;
  name: string | null;
  phone: string | null;
  notes: string | null;
  tags: string[];
  total_bookings: number;
  lifetime_spend_cents: number;
};

export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

export type InvoiceRow = {
  id: string;
  created_at: string;
  booking_id: string | null;
  customer_id: string | null;
  number: string | null;
  status: InvoiceStatus;
  subtotal_cents: number;
  tax_cents: number;
  total_cents: number;
  amount_paid_cents: number;
  currency: string;
  issued_at: string | null;
  due_at: string | null;
  paid_at: string | null;
  notes: string | null;
  square_payment_link_id: string | null;
  square_payment_link_url: string | null;
  square_order_id: string | null;
  square_payment_id: string | null;
};

export type InvoiceLineItemRow = {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_cents: number;
  amount_cents: number;
};

export type PaymentMethod =
  | "cash"
  | "etransfer"
  | "card"
  | "gift_card"
  | "voucher"
  | "other";

export type PaymentRow = {
  id: string;
  invoice_id: string;
  amount_cents: number;
  method: PaymentMethod;
  received_at: string;
  note: string | null;
};

export type BlockedTimeRow = {
  id: string;
  created_at: string;
  start_at: string;
  end_at: string;
  reason: string | null;
  created_by: string | null;
};

export type AdminUserRow = {
  user_id: string;
  email: string | null;
  role: "owner" | "staff";
  created_at: string;
};
