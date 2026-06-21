/**
 * Admin: export bookings as CSV. Honours the same status + search filters as
 * the bookings list. Requires an authenticated admin.
 */
import { requireAdminApi } from "@/lib/admin-auth";
import { listBookings, type BookingFilter } from "@/lib/admin-data";
import { supabaseConfigured, type BookingStatus } from "@/lib/supabase";
import { formatUtcWhen, money } from "@/lib/admin-format";
import {
  estimateTotalCents,
  vehicleSizes,
  locationTypes,
  type VehicleSize,
} from "@/lib/booking";

export const dynamic = "force-dynamic";

const STATUSES: (BookingStatus | "all")[] = [
  "all",
  "pending",
  "confirmed",
  "declined",
  "cancelled",
];

const HEADERS = [
  "Name",
  "Email",
  "Phone",
  "Service",
  "Vehicle",
  "Location",
  "When",
  "Duration (min)",
  "Status",
  "Estimated total",
  "Address",
  "Notes",
];

/** Escape a value for CSV (quote-wrap, double inner quotes). */
function csv(value: string | number): string {
  const s = String(value ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!supabaseConfigured) {
    return new Response("Database not configured.", { status: 503 });
  }

  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status");
  const status = (
    STATUSES.includes(statusParam as BookingStatus | "all")
      ? statusParam
      : "all"
  ) as BookingFilter["status"];
  const search = url.searchParams.get("q")?.trim() || "";

  const bookings = await listBookings({ status, search, limit: 5000 });

  const rows = bookings.map((b) => {
    const vehicleLabel =
      vehicleSizes.find((v) => v.id === b.vehicle)?.label ?? b.vehicle;
    const locationLabel =
      locationTypes.find((l) => l.id === b.location_type)?.label ??
      b.location_type;
    const total = estimateTotalCents(
      b.service_id,
      b.vehicle as VehicleSize,
      b.addons,
    );
    return [
      b.name,
      b.email,
      b.phone,
      b.service_name,
      vehicleLabel,
      locationLabel,
      formatUtcWhen(b.start_at),
      b.duration_minutes,
      b.status,
      money(total),
      b.address ?? "",
      b.notes ?? "",
    ]
      .map(csv)
      .join(",");
  });

  const body = [HEADERS.map(csv).join(","), ...rows].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bookings-${stamp}.csv"`,
    },
  });
}
