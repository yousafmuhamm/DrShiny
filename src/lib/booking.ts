/**
 * Shared, client-safe booking config and types.
 * (No Node-only imports here — this module is used by client components.)
 */
import {
  addons,
  businessHours,
  locationTypes,
  services,
  vehicleSizes,
  type Addon,
  type LocationType,
  type Service,
  type VehicleSize,
} from "@/lib/site";

export type { VehicleSize, LocationType, Addon };
export { services, vehicleSizes, addons, businessHours, locationTypes };

export type TierId = Service["id"];

/** Number of days out the customer can book. */
export const BOOKING_WINDOW_DAYS = businessHours.bookingWindowDays;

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

/** Human "when" label combining a date with a slot label. */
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

export function getAddon(addonId: string): Addon | undefined {
  return addons.find((a) => a.id === addonId);
}

/** Price in cents for a tier + vehicle size. */
export function priceCents(tierId: string, vehicle: VehicleSize): number {
  const tier = getTier(tierId);
  if (!tier) return 0;
  return tier.prices[vehicle] * 100;
}

/** Display label for an add-on's price (fixed / from / quote). */
export function addonPriceLabel(addon: Addon): string {
  switch (addon.priceType) {
    case "fixed":
      return formatMoney(addon.priceCents ?? 0);
    case "from":
      return `From ${formatMoney(addon.priceCents ?? 0)}`;
    case "quote":
      return "Price on quote";
  }
}

/** Total estimate in cents: tier price + sum of add-on prices (quote items = 0). */
export function estimateTotalCents(
  tierId: string,
  vehicle: VehicleSize,
  addonIds: string[] = [],
): number {
  let total = priceCents(tierId, vehicle);
  for (const id of addonIds) {
    const addon = getAddon(id);
    if (addon?.priceCents) total += addon.priceCents;
  }
  return total;
}

/** True if any selected add-on is a range ("from") or quote-only item. */
export function hasEstimatedTotal(addonIds: string[] = []): boolean {
  return addonIds.some((id) => {
    const addon = getAddon(id);
    return addon?.priceType === "from" || addon?.priceType === "quote";
  });
}

/** Total minutes the booking blocks: tier duration + sum of add-on extra time. */
export function bookingDurationMinutes(
  tierId: string,
  addonIds: string[] = [],
): number {
  const tier = getTier(tierId);
  let minutes = tier?.durationMinutes ?? 0;
  for (const id of addonIds) {
    const addon = getAddon(id);
    if (addon) minutes += addon.addMinutes;
  }
  return minutes;
}

/** "3h", "4h 30m", "45m" from a minute count. */
export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

/** "8:00 AM" from minutes past midnight. */
export function minutesToTimeLabel(min: number): string {
  const h24 = Math.floor(min / 60);
  const m = min % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

/**
 * Candidate start times (minutes past midnight) for a job of the given duration.
 * Every `slotStepMinutes` from open, where the job finishes by close.
 */
export function candidateStartMinutes(durationMinutes: number): number[] {
  const { openMinutes, closeMinutes, slotStepMinutes } = businessHours;
  const out: number[] = [];
  for (let m = openMinutes; m + durationMinutes <= closeMinutes; m += slotStepMinutes) {
    out.push(m);
  }
  return out;
}

/** The draft a customer assembles across the three steps. */
export type BookingDraft = {
  tierId: string;
  vehicle: VehicleSize;
  addonIds: string[];
  locationType: LocationType;
  /** Selected date as YYYY-MM-DD (shop-local). */
  date: string;
  /** Start time as minutes past midnight (shop-local). */
  startMinutes: number;
  durationMinutes: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes?: string;
};
