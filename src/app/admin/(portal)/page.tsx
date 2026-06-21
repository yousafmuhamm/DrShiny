import type { Metadata } from "next";
import Link from "next/link";
import { getDashboardStats } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { money, formatUtcWhen } from "@/lib/admin-format";
import {
  Card,
  CardHeader,
  StatCard,
  EmptyState,
  PageTitle,
} from "@/components/admin/ui";
import MiniBarChart from "@/components/admin/MiniBarChart";
import {
  InboxIcon,
  CalendarIcon,
  UsersIcon,
  ReceiptIcon,
} from "@/components/icons";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div>
      <PageTitle
        title="Dashboard"
        subtitle="Your business at a glance."
        action={
          <Link
            href="/admin/calendar"
            className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-850"
          >
            View calendar
          </Link>
        }
      />

      {!supabaseConfigured && (
        <Card className="mb-6">
          <EmptyState
            title="Database not connected"
            hint="Set your Supabase env vars to see live stats."
          />
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/requests" className="block">
          <StatCard
            label="Pending requests"
            value={stats.pendingCount}
            hint="Awaiting your review"
            accent={stats.pendingCount > 0}
            icon={<InboxIcon className="h-5 w-5" />}
          />
        </Link>
        <Link href="/admin/calendar" className="block">
          <StatCard
            label="Upcoming jobs"
            value={stats.upcomingCount}
            hint="Confirmed & scheduled"
            icon={<CalendarIcon className="h-5 w-5" />}
          />
        </Link>
        <Link href="/admin/customers" className="block">
          <StatCard
            label="Customers"
            value={stats.customerCount}
            icon={<UsersIcon className="h-5 w-5" />}
          />
        </Link>
        <Link href="/admin/billing" className="block">
          <StatCard
            label="Outstanding"
            value={money(stats.outstandingCents)}
            hint={`${money(stats.revenueCents)} collected`}
            icon={<ReceiptIcon className="h-5 w-5" />}
          />
        </Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Bookings — last 14 days"
            subtitle="Confirmed appointments per day"
          />
          <div className="p-5">
            {stats.bookingsByDay.length > 0 ? (
              <MiniBarChart data={stats.bookingsByDay} />
            ) : (
              <p className="text-sm text-slate-400">No data yet.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Next up" subtitle="Upcoming confirmed jobs" />
          {stats.upcoming.length === 0 ? (
            <EmptyState title="Nothing scheduled" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.upcoming.map((b) => (
                <li key={b.id} className="px-5 py-3">
                  <p className="text-sm font-medium text-navy-900">{b.name}</p>
                  <p className="text-xs text-slate-500">
                    {b.service_name} · {formatUtcWhen(b.start_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
