/**
 * Shared formatting helpers for the admin portal (Calgary-local display).
 */
import { utcToCalgaryParts } from "@/lib/time";
import { minutesToTimeLabel } from "@/lib/booking";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "Tue, Jun 24" from a YYYY-MM-DD ISO date (no timezone shift). */
export function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${DOW[dt.getUTCDay()]}, ${MON[m - 1]} ${d}`;
}

/** "Tue, Jun 24 · 9:00 AM" from a UTC timestamp, shown in Calgary time. */
export function formatUtcWhen(utcIso: string): string {
  const { isoDate, minutes } = utcToCalgaryParts(new Date(utcIso));
  return `${formatIsoDate(isoDate)} · ${minutesToTimeLabel(minutes)}`;
}

/** "9:00 AM" from a UTC timestamp, Calgary time. */
export function formatUtcTime(utcIso: string): string {
  const { minutes } = utcToCalgaryParts(new Date(utcIso));
  return minutesToTimeLabel(minutes);
}

/** "$1,234.50" from cents. */
export function money(cents: number): string {
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  }).format(cents / 100);
}
