import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { listAdminUsers, listBlockedTimes } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { businessHours, shopAddress, services } from "@/lib/site";
import { minutesToTimeLabel, minutesToLabel } from "@/lib/booking";
import { formatUtcWhen } from "@/lib/admin-format";
import {
  Card,
  CardHeader,
  EmptyState,
  PageTitle,
} from "@/components/admin/ui";
import BlockedTimesManager from "@/components/admin/BlockedTimesManager";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const [team, blocked] = await Promise.all([
    supabaseConfigured ? listAdminUsers() : [],
    supabaseConfigured ? listBlockedTimes(new Date().toISOString()) : [],
  ]);

  const addressUnset = shopAddress.startsWith("TODO");

  return (
    <div>
      <PageTitle
        title="Settings"
        subtitle="Your team, availability, and business configuration."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Admin team"
            subtitle="Who can access this portal."
          />
          {team.length === 0 ? (
            <EmptyState
              title="No admins listed"
              hint="Add user IDs to the admin_users table in Supabase."
            />
          ) : (
            <ul className="divide-y divide-slate-50">
              {team.map((u) => (
                <li
                  key={u.user_id}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-navy-900">
                      {u.email || u.user_id.slice(0, 8)}
                      {u.user_id === admin.userId && (
                        <span className="ml-2 text-xs text-teal-600">(you)</span>
                      )}
                    </p>
                    <p className="text-xs capitalize text-slate-400">{u.role}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            To add a teammate: create their login in Supabase
            (Authentication → Users), then add their user ID to the{" "}
            <code className="rounded bg-slate-100 px-1">admin_users</code> table.
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Business hours"
            subtitle="Used to generate bookable time slots."
          />
          <div className="space-y-2 p-5 text-sm">
            <Row label="Time zone" value={businessHours.timeZone} />
            <Row
              label="Open"
              value={minutesToTimeLabel(businessHours.openMinutes)}
            />
            <Row
              label="Close"
              value={minutesToTimeLabel(businessHours.closeMinutes)}
            />
            <Row
              label="Slot step"
              value={minutesToLabel(businessHours.slotStepMinutes)}
            />
            <Row
              label="Booking window"
              value={`${businessHours.bookingWindowDays} days`}
            />
            <Row
              label="Shop address"
              value={addressUnset ? "Not set" : shopAddress}
              warn={addressUnset}
            />
            <p className="pt-2 text-xs text-slate-400">
              These are configured in code (<code>src/lib/site.ts</code>). Ask
              your developer to change hours or the shop address.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Services"
            subtitle="Packages offered and their booked duration."
          />
          <ul className="divide-y divide-slate-50">
            {services.map((s) => {
              const durs = s.durations
                ? Object.values(s.durations)
                : [s.durationMinutes];
              const min = Math.min(...durs);
              const max = Math.max(...durs);
              const durationLabel =
                min === max
                  ? minutesToLabel(min)
                  : `${minutesToLabel(min)} – ${minutesToLabel(max)}`;
              return (
                <li
                  key={s.id}
                  className="flex items-center justify-between px-5 py-3 text-sm"
                >
                  <span className="font-medium text-navy-900">{s.name}</span>
                  <span className="text-slate-500">{durationLabel}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Blocked time"
            subtitle="Days off and breaks the public can't book."
          />
          <div className="p-5">
            <BlockedTimesManager
              initial={blocked.map((b) => ({
                id: b.id,
                label: `${formatUtcWhen(b.start_at)} → ${formatUtcWhen(
                  b.end_at,
                )}`,
                reason: b.reason,
              }))}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  warn = false,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-500">{label}</span>
      <span className={warn ? "font-medium text-amber-600" : "text-navy-900"}>
        {value}
      </span>
    </div>
  );
}
