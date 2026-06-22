/**
 * Server-only data-access layer for the admin portal + public booking flow.
 * Centralizes Supabase queries so pages and route handlers stay thin. Uses the
 * service-role client (bypasses RLS) — never import from a client component.
 */
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { utcToCalgaryParts } from "@/lib/time";
import type {
  BookingRow,
  BookingStatus,
  CustomerRow,
  InvoiceRow,
  InvoiceLineItemRow,
  PaymentRow,
  BlockedTimeRow,
  AdminUserRow,
} from "@/lib/supabase";

const BOOKING_COLS =
  "id, created_at, service_id, service_name, vehicle, addons, location_type, start_at, end_at, duration_minutes, name, email, phone, address, notes, status, reviewed_at, reviewed_by, decline_reason, source, customer_id";

/**
 * Sanitize a free-text search term before embedding it in a PostgREST `.or()`
 * filter string. Commas, parentheses, backslashes and the `*`/`%` wildcards are
 * structural in that syntax — left unescaped, a crafted term could alter the
 * query (filter injection). We strip them and cap the length.
 */
function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[,()\\*%]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

// ── Bookings ────────────────────────────────────────────────────────────────

/** Pending requests, oldest first (FIFO review queue). */
export async function getPendingBookings(): Promise<BookingRow[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("bookings")
    .select(BOOKING_COLS)
    .eq("status", "pending")
    .order("start_at", { ascending: true });
  if (error) {
    console.error("getPendingBookings failed", error);
    return [];
  }
  return (data ?? []) as BookingRow[];
}

/** Count of pending requests (for sidebar badge). */
export async function getPendingCount(): Promise<number> {
  if (!supabaseConfigured) return 0;
  const { count } = await getSupabase()
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return count ?? 0;
}

/** A single booking by id. */
export async function getBooking(id: string): Promise<BookingRow | null> {
  if (!supabaseConfigured) return null;
  const { data, error } = await getSupabase()
    .from("bookings")
    .select(BOOKING_COLS)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("getBooking failed", error);
    return null;
  }
  return (data as BookingRow) ?? null;
}

export type BookingFilter = {
  status?: BookingStatus | "all";
  search?: string;
  limit?: number;
};

/** Bookings list with optional status filter + text search (name/email/phone). */
export async function listBookings(
  filter: BookingFilter = {},
): Promise<BookingRow[]> {
  if (!supabaseConfigured) return [];
  let q = getSupabase()
    .from("bookings")
    .select(BOOKING_COLS)
    .order("start_at", { ascending: false })
    .limit(filter.limit ?? 200);

  if (filter.status && filter.status !== "all") {
    q = q.eq("status", filter.status);
  }
  const search = sanitizeSearchTerm(filter.search ?? "");
  if (search) {
    const like = `%${search}%`;
    q = q.or(`name.ilike.${like},email.ilike.${like},phone.ilike.${like}`);
  }

  const { data, error } = await q;
  if (error) {
    console.error("listBookings failed", error);
    return [];
  }
  return (data ?? []) as BookingRow[];
}

/** Confirmed bookings whose start falls within [fromIso, toIso). For calendar. */
export async function getConfirmedBookingsBetween(
  fromIso: string,
  toIso: string,
): Promise<BookingRow[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("bookings")
    .select(BOOKING_COLS)
    .in("status", ["pending", "confirmed"])
    .gte("start_at", fromIso)
    .lt("start_at", toIso)
    .order("start_at", { ascending: true });
  if (error) {
    console.error("getConfirmedBookingsBetween failed", error);
    return [];
  }
  return (data ?? []) as BookingRow[];
}

// ── Customers ───────────────────────────────────────────────────────────────

/**
 * Find or create a customer by (lowercased) email, filling in name/phone when
 * they're missing. Returns the customer id, or null if Supabase is unconfigured.
 */
export async function upsertCustomerForBooking(args: {
  email: string;
  name: string;
  phone: string;
}): Promise<string | null> {
  if (!supabaseConfigured) return null;
  const supabase = getSupabase();
  const email = args.email.trim().toLowerCase();

  const { data: existing } = await supabase
    .from("customers")
    .select("id, name, phone")
    .eq("email", email)
    .maybeSingle<Pick<CustomerRow, "id" | "name" | "phone">>();

  if (existing) {
    // Backfill any missing contact details.
    const patch: Partial<Pick<CustomerRow, "name" | "phone">> = {};
    if (!existing.name && args.name) patch.name = args.name;
    if (!existing.phone && args.phone) patch.phone = args.phone;
    if (Object.keys(patch).length) {
      await supabase.from("customers").update(patch).eq("id", existing.id);
    }
    return existing.id;
  }

  const { data: created, error } = await supabase
    .from("customers")
    .insert({ email, name: args.name || null, phone: args.phone || null })
    .select("id")
    .single();
  if (error) {
    console.error("upsertCustomerForBooking failed", error);
    return null;
  }
  return created.id as string;
}

/** All customers, most recent first. */
export async function listCustomers(search?: string): Promise<CustomerRow[]> {
  if (!supabaseConfigured) return [];
  let q = getSupabase()
    .from("customers")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  const s = sanitizeSearchTerm(search ?? "");
  if (s) {
    const like = `%${s}%`;
    q = q.or(`name.ilike.${like},email.ilike.${like},phone.ilike.${like}`);
  }
  const { data, error } = await q;
  if (error) {
    console.error("listCustomers failed", error);
    return [];
  }
  return (data ?? []) as CustomerRow[];
}

export async function getCustomer(id: string): Promise<CustomerRow | null> {
  if (!supabaseConfigured) return null;
  const { data, error } = await getSupabase()
    .from("customers")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("getCustomer failed", error);
    return null;
  }
  return (data as CustomerRow) ?? null;
}

/** A customer's bookings (most recent first). */
export async function getCustomerBookings(
  customerId: string,
): Promise<BookingRow[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("bookings")
    .select(BOOKING_COLS)
    .eq("customer_id", customerId)
    .order("start_at", { ascending: false });
  if (error) {
    console.error("getCustomerBookings failed", error);
    return [];
  }
  return (data ?? []) as BookingRow[];
}

/** A customer's invoices (most recent first). */
export async function getCustomerInvoices(
  customerId: string,
): Promise<InvoiceRow[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("invoices")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getCustomerInvoices failed", error);
    return [];
  }
  return (data ?? []) as InvoiceRow[];
}

// ── Invoices ────────────────────────────────────────────────────────────────

export type InvoiceWithCustomer = InvoiceRow & {
  customer: Pick<CustomerRow, "id" | "name" | "email"> | null;
};

export async function listInvoices(): Promise<InvoiceWithCustomer[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("invoices")
    .select("*, customer:customers(id, name, email)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    console.error("listInvoices failed", error);
    return [];
  }
  return (data ?? []) as InvoiceWithCustomer[];
}

export type InvoiceDetail = {
  invoice: InvoiceRow;
  customer: CustomerRow | null;
  booking: BookingRow | null;
  lineItems: InvoiceLineItemRow[];
  payments: PaymentRow[];
};

export async function getInvoiceDetail(
  id: string,
): Promise<InvoiceDetail | null> {
  if (!supabaseConfigured) return null;
  const supabase = getSupabase();
  const { data: invoice, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !invoice) {
    if (error) console.error("getInvoiceDetail failed", error);
    return null;
  }
  const inv = invoice as InvoiceRow;

  const [lineItems, payments, customer, booking] = await Promise.all([
    supabase
      .from("invoice_line_items")
      .select("*")
      .eq("invoice_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("payments")
      .select("*")
      .eq("invoice_id", id)
      .order("received_at", { ascending: true }),
    inv.customer_id
      ? supabase.from("customers").select("*").eq("id", inv.customer_id).maybeSingle()
      : Promise.resolve({ data: null }),
    inv.booking_id
      ? supabase.from("bookings").select(BOOKING_COLS).eq("id", inv.booking_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    invoice: inv,
    lineItems: (lineItems.data ?? []) as InvoiceLineItemRow[],
    payments: (payments.data ?? []) as PaymentRow[],
    customer: (customer.data as CustomerRow) ?? null,
    booking: (booking.data as BookingRow) ?? null,
  };
}

// ── Blocked time ────────────────────────────────────────────────────────────

export async function listBlockedTimes(
  fromIso?: string,
): Promise<BlockedTimeRow[]> {
  if (!supabaseConfigured) return [];
  let q = getSupabase()
    .from("blocked_times")
    .select("*")
    .order("start_at", { ascending: true });
  if (fromIso) q = q.gte("end_at", fromIso);
  const { data, error } = await q;
  if (error) {
    console.error("listBlockedTimes failed", error);
    return [];
  }
  return (data ?? []) as BlockedTimeRow[];
}

// ── Admin team ──────────────────────────────────────────────────────────────

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  if (!supabaseConfigured) return [];
  const { data, error } = await getSupabase()
    .from("admin_users")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) {
    console.error("listAdminUsers failed", error);
    return [];
  }
  return (data ?? []) as AdminUserRow[];
}

// ── Calendar ────────────────────────────────────────────────────────────────

export type CalendarEvent = {
  id: string;
  kind: "booking" | "block";
  /** Calgary-local YYYY-MM-DD of the start. */
  date: string;
  startMinutes: number;
  endMinutes: number;
  title: string;
  status?: BookingStatus;
  /** Original UTC start, for sorting / linking. */
  startAt: string;
};

/**
 * All bookings (pending + confirmed) and blocked periods whose start falls in
 * [fromIso, toIso). Returned as Calgary-local minute ranges for grid rendering.
 */
export async function getCalendarEvents(
  fromIso: string,
  toIso: string,
): Promise<CalendarEvent[]> {
  if (!supabaseConfigured) return [];
  const supabase = getSupabase();

  const [bookings, blocks] = await Promise.all([
    supabase
      .from("bookings")
      .select("id, service_name, name, status, start_at, end_at")
      .in("status", ["pending", "confirmed"])
      .gte("start_at", fromIso)
      .lt("start_at", toIso),
    supabase
      .from("blocked_times")
      .select("id, reason, start_at, end_at")
      .gte("start_at", fromIso)
      .lt("start_at", toIso),
  ]);

  const events: CalendarEvent[] = [];
  for (const b of bookings.data ?? []) {
    const start = utcToCalgaryParts(new Date(b.start_at));
    const end = utcToCalgaryParts(new Date(b.end_at));
    events.push({
      id: b.id,
      kind: "booking",
      date: start.isoDate,
      startMinutes: start.minutes,
      // If the booking spans past midnight, clamp to end of day for display.
      endMinutes: end.isoDate === start.isoDate ? end.minutes : 24 * 60,
      title: `${b.name} · ${b.service_name}`,
      status: b.status as BookingStatus,
      startAt: b.start_at,
    });
  }
  for (const bl of blocks.data ?? []) {
    const start = utcToCalgaryParts(new Date(bl.start_at));
    const end = utcToCalgaryParts(new Date(bl.end_at));
    events.push({
      id: bl.id,
      kind: "block",
      date: start.isoDate,
      startMinutes: start.minutes,
      endMinutes: end.isoDate === start.isoDate ? end.minutes : 24 * 60,
      title: bl.reason || "Blocked",
      startAt: bl.start_at,
    });
  }
  return events;
}

// ── Dashboard ───────────────────────────────────────────────────────────────

export type DashboardStats = {
  pendingCount: number;
  upcomingCount: number;
  customerCount: number;
  revenueCents: number; // total payments received (all time)
  outstandingCents: number; // unpaid invoice balances
  /** Confirmed bookings per day for the last 14 days (for the mini-chart). */
  bookingsByDay: { date: string; count: number }[];
  /** The next few confirmed appointments. */
  upcoming: BookingRow[];
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const empty: DashboardStats = {
    pendingCount: 0,
    upcomingCount: 0,
    customerCount: 0,
    revenueCents: 0,
    outstandingCents: 0,
    bookingsByDay: [],
    upcoming: [],
  };
  if (!supabaseConfigured) return empty;
  const supabase = getSupabase();
  const nowIso = new Date().toISOString();

  const [
    pending,
    upcomingCount,
    customers,
    payments,
    invoices,
    recentConfirmed,
    upcoming,
  ] = await Promise.all([
    supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("status", "confirmed")
      .gte("start_at", nowIso),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("payments").select("amount_cents"),
    supabase.from("invoices").select("total_cents, amount_paid_cents, status"),
    supabase
      .from("bookings")
      .select("start_at")
      .eq("status", "confirmed")
      .gte("start_at", new Date(Date.now() - 14 * 86400000).toISOString()),
    supabase
      .from("bookings")
      .select(BOOKING_COLS)
      .eq("status", "confirmed")
      .gte("start_at", nowIso)
      .order("start_at", { ascending: true })
      .limit(5),
  ]);

  const revenueCents = (payments.data ?? []).reduce(
    (sum, p: { amount_cents: number }) => sum + p.amount_cents,
    0,
  );
  const outstandingCents = (invoices.data ?? [])
    .filter((i: { status: string }) => i.status === "sent")
    .reduce(
      (sum, i: { total_cents: number; amount_paid_cents: number }) =>
        sum + Math.max(0, i.total_cents - i.amount_paid_cents),
      0,
    );

  // Bucket confirmed bookings into the last 14 days (UTC-day granularity).
  const buckets = new Map<string, number>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const row of recentConfirmed.data ?? []) {
    const key = new Date((row as { start_at: string }).start_at)
      .toISOString()
      .slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  const bookingsByDay = [...buckets.entries()].map(([date, count]) => ({
    date,
    count,
  }));

  return {
    pendingCount: pending.count ?? 0,
    upcomingCount: upcomingCount.count ?? 0,
    customerCount: customers.count ?? 0,
    revenueCents,
    outstandingCents,
    bookingsByDay,
    upcoming: (upcoming.data ?? []) as BookingRow[],
  };
}
