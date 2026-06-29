import type { Metadata } from "next";
import { getCalendarEvents } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { calgaryWallToUtc } from "@/lib/time";
import { businessHours } from "@/lib/site";
import { activePricing } from "@/lib/pricing-config";
import { getPricingConfig } from "@/lib/pricing-data";
import { Card, EmptyState, PageTitle } from "@/components/admin/ui";
import CalendarWeek from "@/components/admin/CalendarWeek";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

/** Calgary-local YYYY-MM-DD for "today". */
function todayIsoCalgary(): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: businessHours.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(new Date()); // en-CA gives YYYY-MM-DD
}

/** Monday of the week containing the given ISO date (Calgary-local). */
function weekStart(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay(); // 0=Sun
  const diff = (dow + 6) % 7; // days since Monday
  dt.setUTCDate(dt.getUTCDate() - diff);
  return dt.toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const params = await searchParams;
  const today = todayIsoCalgary();
  const anchor =
    params.week && /^\d{4}-\d{2}-\d{2}$/.test(params.week)
      ? params.week
      : today;
  const start = weekStart(anchor);
  const end = addDays(start, 7);

  // UTC window covering the Calgary-local week.
  const fromIso = calgaryWallToUtc(start, 0).toISOString();
  const toIso = calgaryWallToUtc(end, 0).toISOString();

  const events = supabaseConfigured
    ? await getCalendarEvents(fromIso, toIso)
    : [];
  const pricing = activePricing(await getPricingConfig());

  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  return (
    <div>
      <PageTitle
        title="Calendar"
        subtitle="Your week at a glance. Click a job to view, reschedule, or add a booking."
      />

      {!supabaseConfigured ? (
        <Card>
          <EmptyState
            title="Database not connected"
            hint="Set your Supabase env vars to use the calendar."
          />
        </Card>
      ) : (
        <CalendarWeek
          pricing={pricing}
          weekStart={start}
          days={days}
          today={today}
          events={events}
          openMinutes={businessHours.openMinutes}
          closeMinutes={businessHours.closeMinutes}
          prevWeek={addDays(start, -7)}
          nextWeek={addDays(start, 7)}
        />
      )}
    </div>
  );
}
