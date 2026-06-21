import type { Metadata } from "next";
import Link from "next/link";
import { listBookings, type BookingFilter } from "@/lib/admin-data";
import { supabaseConfigured, type BookingStatus } from "@/lib/supabase";
import { formatUtcWhen, money } from "@/lib/admin-format";
import {
  estimateTotalCents,
  hasEstimatedTotal,
  vehicleSizes,
  type VehicleSize,
} from "@/lib/booking";
import {
  Card,
  EmptyState,
  PageTitle,
  StatusBadge,
} from "@/components/admin/ui";
import BookingsToolbar from "@/components/admin/BookingsToolbar";

export const metadata: Metadata = { title: "Bookings" };
export const dynamic = "force-dynamic";

const STATUSES: (BookingStatus | "all")[] = [
  "all",
  "pending",
  "confirmed",
  "declined",
  "cancelled",
];

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const status = (
    STATUSES.includes(params.status as BookingStatus | "all")
      ? params.status
      : "all"
  ) as BookingFilter["status"];
  const search = params.q?.trim() || "";

  const bookings = supabaseConfigured
    ? await listBookings({ status, search })
    : [];

  return (
    <div>
      <PageTitle
        title="Bookings"
        subtitle="Every request and appointment, newest first."
        action={
          <Link
            href={`/api/admin/bookings/export${buildExportQs(status, search)}`}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:border-teal-300"
          >
            Export CSV
          </Link>
        }
      />

      {!supabaseConfigured ? (
        <Card>
          <EmptyState
            title="Database not connected"
            hint="Set your Supabase env vars to see bookings."
          />
        </Card>
      ) : (
        <Card>
          <BookingsToolbar status={status ?? "all"} search={search} />

          {bookings.length === 0 ? (
            <EmptyState
              title="No bookings found"
              hint="Try a different status or search term."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">Service</th>
                    <th className="px-5 py-3 font-semibold">When</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Est.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {bookings.map((b) => {
                    const vehicleLabel =
                      vehicleSizes.find((v) => v.id === b.vehicle)?.label ??
                      b.vehicle;
                    const total = estimateTotalCents(
                      b.service_id,
                      b.vehicle as VehicleSize,
                      b.addons,
                    );
                    const est = hasEstimatedTotal(b.addons);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <Link
                            href={`/admin/bookings/${b.id}`}
                            className="font-medium text-navy-900 hover:text-teal-700"
                          >
                            {b.name}
                          </Link>
                          <div className="text-xs text-slate-400">{b.phone}</div>
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {b.service_name}
                          <div className="text-xs text-slate-400">
                            {vehicleLabel}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {formatUtcWhen(b.start_at)}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-5 py-3 text-right font-medium text-navy-900">
                          {est ? `From ${money(total)}` : money(total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function buildExportQs(
  status: BookingFilter["status"],
  search: string,
): string {
  const qs = new URLSearchParams();
  if (status && status !== "all") qs.set("status", status);
  if (search) qs.set("q", search);
  const s = qs.toString();
  return s ? `?${s}` : "";
}
