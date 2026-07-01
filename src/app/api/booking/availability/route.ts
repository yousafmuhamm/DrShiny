import { NextResponse } from "next/server";
import {
  availableDates,
  candidateStartMinutes,
  minutesToTimeLabel,
} from "@/lib/booking";
import { serviceDurationMinutes, vehicleSizes, type VehicleSize } from "@/lib/site";
import { activePricing } from "@/lib/pricing-config";
import { getPricingConfig } from "@/lib/pricing-data";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { calgaryWallToUtc } from "@/lib/time";

export const dynamic = "force-dynamic";

type Slot = { startMinutes: number; label: string; available: boolean };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") ?? "";
  const service = searchParams.get("service") ?? "";
  const vehicleParam = searchParams.get("vehicle") ?? "";
  const vehicle: VehicleSize = vehicleSizes.some((v) => v.id === vehicleParam)
    ? (vehicleParam as VehicleSize)
    : "sedan";
  const addonIds = (searchParams.get("addons") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const pricing = activePricing(await getPricingConfig());
  const tier = pricing.services.find((s) => s.id === service);
  if (!tier) {
    return NextResponse.json(
      { error: "Unknown service." },
      { status: 400 },
    );
  }
  if (!availableDates().includes(date)) {
    return NextResponse.json(
      { error: "That date is outside the booking window." },
      { status: 400 },
    );
  }

  const durationMinutes =
    serviceDurationMinutes(tier, vehicle) +
    addonIds.reduce((sum, id) => {
      const addon = pricing.addons.find((a) => a.id === id);
      return sum + (addon?.addMinutes ?? 0);
    }, 0);
  const candidates = candidateStartMinutes(durationMinutes);
  const now = Date.now();

  // Bookings + blocked time overlapping this calendar day (Calgary-local).
  const dayStart = calgaryWallToUtc(date, 0).getTime();
  const dayEnd = calgaryWallToUtc(date, 24 * 60).getTime();
  const busy: { start: number; end: number }[] = [];

  if (supabaseConfigured) {
    const supabase = getSupabase();
    const dayStartIso = new Date(dayStart).toISOString();
    const dayEndIso = new Date(dayEnd).toISOString();

    // Pending + confirmed bookings both hold their slot.
    const { data, error } = await supabase
      .from("bookings")
      .select("start_at, end_at")
      .in("status", ["pending", "confirmed"])
      .lt("start_at", dayEndIso)
      .gt("end_at", dayStartIso);
    if (error) {
      console.error("availability query failed", error);
      return NextResponse.json(
        { error: "Could not load availability. Please try again." },
        { status: 500 },
      );
    }
    for (const row of data ?? []) {
      busy.push({
        start: new Date(row.start_at).getTime(),
        end: new Date(row.end_at).getTime(),
      });
    }

    // Owner-blocked time (days off / breaks) also blocks the calendar.
    const { data: blocks, error: blocksError } = await supabase
      .from("blocked_times")
      .select("start_at, end_at")
      .lt("start_at", dayEndIso)
      .gt("end_at", dayStartIso);
    if (blocksError) {
      console.error("blocked-times query failed", blocksError);
      return NextResponse.json(
        { error: "Could not load availability. Please try again." },
        { status: 500 },
      );
    }
    for (const row of blocks ?? []) {
      busy.push({
        start: new Date(row.start_at).getTime(),
        end: new Date(row.end_at).getTime(),
      });
    }
  }

  const slots: Slot[] = candidates.map((startMinutes) => {
    const startUtc = calgaryWallToUtc(date, startMinutes).getTime();
    const endUtc = startUtc + durationMinutes * 60000;
    const isFuture = startUtc > now;
    const overlaps = busy.some((b) => startUtc < b.end && endUtc > b.start);
    return {
      startMinutes,
      label: minutesToTimeLabel(startMinutes),
      available: isFuture && !overlaps,
    };
  });

  return NextResponse.json({ date, durationMinutes, slots });
}
