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
  status: "confirmed" | "cancelled";
};
