/**
 * Server-only helpers that turn a persisted BookingRow into the shapes our
 * email + calendar senders expect. Shared by the public booking route and the
 * admin approve / reschedule routes so the mapping stays in one place.
 */
import {
  addons,
  estimateTotalCents,
  formatMoney,
  getTier,
  hasEstimatedTotal,
  locationTypes,
  vehicleSizes,
  type VehicleSize,
} from "@/lib/booking";
import { shopAddress } from "@/lib/site";
import { buildIcs } from "@/lib/ics";
import { formatUtcWhen } from "@/lib/admin-format";
import { OWNER_EMAIL, type EmailBooking } from "@/lib/email";
import type { BookingRow } from "@/lib/supabase";

/** Build the EmailBooking summary used by every booking email. */
export function emailBookingFromRow(row: BookingRow): EmailBooking {
  const vehicleLabel =
    vehicleSizes.find((v) => v.id === row.vehicle)?.label ?? row.vehicle;
  const addonLabels = row.addons.map(
    (id) => addons.find((a) => a.id === id)?.label ?? id,
  );
  const location = locationTypes.find((l) => l.id === row.location_type);
  const resolvedAddress = row.address || shopAddress;
  const totalCents = estimateTotalCents(
    row.service_id,
    row.vehicle as VehicleSize,
    row.addons,
  );

  return {
    serviceName: row.service_name,
    vehicleLabel,
    addonLabels,
    locationLabel: location?.label ?? row.location_type,
    whenLabel: formatUtcWhen(row.start_at),
    durationMinutes: row.duration_minutes,
    totalCents,
    totalIsEstimate: hasEstimatedTotal(row.addons),
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: resolvedAddress,
    notes: row.notes || undefined,
  };
}

/** Build a calendar invite (.ics) string for a confirmed booking row. */
export function icsFromRow(row: BookingRow): string {
  const vehicleLabel =
    vehicleSizes.find((v) => v.id === row.vehicle)?.label ?? row.vehicle;
  const addonLabels = row.addons.map(
    (id) => addons.find((a) => a.id === id)?.label ?? id,
  );
  const location = locationTypes.find((l) => l.id === row.location_type);
  const resolvedAddress = row.address || shopAddress;
  const start = new Date(row.start_at);
  const end = new Date(row.end_at);

  return buildIcs({
    uid: `${row.id}@drshiny`,
    start,
    end,
    summary: `Dr. Shiny — ${row.service_name} (${vehicleLabel})`,
    description: [
      `Service: ${row.service_name} (${vehicleLabel})`,
      addonLabels.length ? `Add-ons: ${addonLabels.join(", ")}` : "",
      `Location: ${location?.label ?? row.location_type}`,
      `Customer: ${row.name} · ${row.phone} · ${row.email}`,
      resolvedAddress ? `Address: ${resolvedAddress}` : "",
      row.notes ? `Notes: ${row.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    location: resolvedAddress,
    organizerEmail: OWNER_EMAIL,
    attendeeEmail: row.email,
  });
}

/** A short, human "From $X" / "$X" estimate string for a booking row. */
export function estimateLabelFromRow(row: BookingRow): string {
  const total = estimateTotalCents(
    row.service_id,
    row.vehicle as VehicleSize,
    row.addons,
  );
  const tier = getTier(row.service_id);
  if (!tier) return formatMoney(total);
  return hasEstimatedTotal(row.addons)
    ? `From ${formatMoney(total)}`
    : formatMoney(total);
}
