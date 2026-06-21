/**
 * Server-only, DST-correct conversion between Calgary (America/Edmonton)
 * wall-clock time and UTC `Date` objects.
 *
 * We never construct dates from naive local strings (which would use the
 * server's timezone). Instead we find the exact UTC instant whose Calgary
 * wall-clock representation matches the requested date + minutes.
 */
import { businessHours } from "@/lib/site";

const TIME_ZONE = businessHours.timeZone;

/**
 * Offset (in minutes) of the given timezone from UTC at a specific instant.
 * Positive means the zone is behind UTC (e.g. Calgary MDT = -360 → returns -360).
 */
function zoneOffsetMinutes(utc: Date): number {
  // Format the UTC instant as it appears in the target zone, then diff.
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = dtf.formatToParts(utc);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  let hour = get("hour");
  if (hour === 24) hour = 0;
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    hour,
    get("minute"),
    get("second"),
  );
  return (asUtc - utc.getTime()) / 60000;
}

/**
 * Convert a Calgary wall-clock date + minutes-past-midnight into a UTC `Date`.
 * Handles DST by resolving the offset at the candidate instant.
 */
export function calgaryWallToUtc(isoDate: string, minutes: number): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;

  // First guess: treat the wall time as if it were UTC, then correct by the
  // offset at that guessed instant. A second pass settles DST boundary cases.
  const guess = new Date(Date.UTC(y, m - 1, d, hour, minute, 0));
  let offset = zoneOffsetMinutes(guess);
  let result = new Date(guess.getTime() - offset * 60000);
  const offset2 = zoneOffsetMinutes(result);
  if (offset2 !== offset) {
    offset = offset2;
    result = new Date(guess.getTime() - offset * 60000);
  }
  return result;
}

/** Calgary wall-clock parts (date + minutes past midnight) for a UTC instant. */
export function utcToCalgaryParts(utc: Date): {
  isoDate: string;
  minutes: number;
} {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = dtf.formatToParts(utc);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  let hour = Number(get("hour"));
  if (hour === 24) hour = 0;
  const minutes = hour * 60 + Number(get("minute"));
  const isoDate = `${get("year")}-${get("month")}-${get("day")}`;
  return { isoDate, minutes };
}
