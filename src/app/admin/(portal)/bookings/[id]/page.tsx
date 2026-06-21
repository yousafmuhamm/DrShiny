import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBooking } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { formatUtcWhen } from "@/lib/admin-format";
import { Card, CardHeader, PageTitle, StatusBadge } from "@/components/admin/ui";
import BookingDetails from "@/components/admin/BookingDetails";
import BookingActions from "@/components/admin/BookingActions";

export const metadata: Metadata = { title: "Booking" };
export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!supabaseConfigured) notFound();
  const booking = await getBooking(id);
  if (!booking) notFound();

  return (
    <div>
      <PageTitle
        title="Booking"
        subtitle={formatUtcWhen(booking.start_at)}
        action={
          <Link
            href="/admin/bookings"
            className="text-sm font-semibold text-slate-500 hover:text-navy-900"
          >
            ← Back to bookings
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Details"
            action={<StatusBadge status={booking.status} />}
          />
          <div className="p-5">
            <BookingDetails booking={booking} />
            {booking.status === "declined" && booking.decline_reason && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <span className="font-semibold">Decline reason:</span>{" "}
                {booking.decline_reason}
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Actions" />
            <div className="p-5">
              <BookingActions booking={booking} />
            </div>
          </Card>

          {booking.customer_id && (
            <Card>
              <CardHeader title="Customer record" />
              <div className="p-5">
                <Link
                  href={`/admin/customers/${booking.customer_id}`}
                  className="text-sm font-semibold text-teal-600 hover:text-teal-700"
                >
                  View full history →
                </Link>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
