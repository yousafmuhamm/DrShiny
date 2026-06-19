/**
 * Shared, client-safe booking config and types.
 * (No Node-only imports here — this module is used by client components.)
 */
import { services, vehicleSizes, type Service, type VehicleSize } from "@/lib/site";

export type { VehicleSize };
export { services, vehicleSizes };

export type TierId = Service["id"];

/** Bookable time slots offered each day. */
export const timeSlots = [
  "8:00 AM",
  "9:30 AM",
  "11:00 AM",
  "1:00 PM",
  "2:30 PM",
  "4:00 PM",
  "5:30 PM",
] as const;
export type TimeSlot = (typeof timeSlots)[number];

/** Number of days out the customer can book. */
export const BOOKING_WINDOW_DAYS = 21;

/** ISO date string (YYYY-MM-DD) in local time, no timezone surprises. */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

/** The list of selectable dates, starting tomorrow. */
export function availableDates(from: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = 1; i <= BOOKING_WINDOW_DAYS; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    out.push(toISODate(d));
  }
  return out;
}

const longDate = new Intl.DateTimeFormat("en-CA", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

const isISODate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** "Tue, Jun 24" from a YYYY-MM-DD string (parsed as local). */
export function formatDate(iso: string): string {
  if (!isISODate(iso)) return iso;
  const [y, m, d] = iso.split("-").map(Number);
  return longDate.format(new Date(y, m - 1, d));
}

/** Human "when" label that tolerates a missing/loose date (e.g. from Calendly). */
export function formatWhen(date: string, slot: string): string {
  if (isISODate(date)) return `${formatDate(date)}${slot ? `, ${slot}` : ""}`;
  return slot || date || "Scheduled";
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: 0,
  }).format(cents / 100);
}

export function getTier(tierId: string): Service | undefined {
  return services.find((s) => s.id === tierId);
}

/** Price in cents for a tier + vehicle size. */
export function priceCents(tierId: string, vehicle: VehicleSize): number {
  const tier = getTier(tierId);
  if (!tier) return 0;
  return tier.prices[vehicle] * 100;
}

/** The draft a customer assembles across the three steps. */
export type BookingDraft = {
  date: string;
  slot: string;
  tierId: string;
  vehicle: VehicleSize;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes?: string;
  /** Calendly scheduled-event + invitee URIs (set in Step 1). */
  calendlyEventUri?: string;
  calendlyInviteeUri?: string;
};

/** What we persist in the Stripe PaymentIntent metadata (all values are strings). */
export type BookingMetadata = {
  app: "drshiny";
  date: string;
  slot: string;
  tierId: string;
  tierName: string;
  vehicle: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  calendlyEventUri: string;
  calendlyInviteeUri: string;
};

/** Result of a completed Calendly scheduling, surfaced to the wizard. */
export type ScheduledEvent = {
  date: string;
  slot: string;
  eventUri: string;
  inviteeUri: string;
  name?: string;
  email?: string;
};
