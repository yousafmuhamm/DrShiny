import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCustomer,
  getCustomerBookings,
  getCustomerInvoices,
} from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { formatUtcWhen, money } from "@/lib/admin-format";
import {
  Card,
  CardHeader,
  EmptyState,
  PageTitle,
  StatCard,
  StatusBadge,
  InvoiceBadge,
} from "@/components/admin/ui";
import { PhoneIcon, MailIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Customer" };
export const dynamic = "force-dynamic";

export default async function CustomerProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!supabaseConfigured) notFound();

  const [customer, bookings, invoices] = await Promise.all([
    getCustomer(id),
    getCustomerBookings(id),
    getCustomerInvoices(id),
  ]);
  if (!customer) notFound();

  const outstanding = invoices
    .filter((i) => i.status === "sent")
    .reduce((sum, i) => sum + (i.total_cents - i.amount_paid_cents), 0);

  return (
    <div>
      <PageTitle
        title={customer.name || "Customer"}
        subtitle={customer.email}
        action={
          <Link
            href="/admin/customers"
            className="text-sm font-semibold text-slate-500 hover:text-navy-900"
          >
            ← Back to customers
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total bookings" value={customer.total_bookings} />
        <StatCard
          label="Lifetime spend"
          value={money(customer.lifetime_spend_cents)}
        />
        <StatCard
          label="Outstanding"
          value={money(outstanding)}
          accent={outstanding > 0}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Booking history" />
            {bookings.length === 0 ? (
              <EmptyState title="No bookings yet" />
            ) : (
              <ul className="divide-y divide-slate-50">
                {bookings.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div>
                      <Link
                        href={`/admin/bookings/${b.id}`}
                        className="text-sm font-medium text-navy-900 hover:text-teal-700"
                      >
                        {b.service_name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {formatUtcWhen(b.start_at)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Invoices"
              action={
                <Link
                  href={`/admin/billing/new?customer=${customer.id}`}
                  className="text-xs font-semibold text-teal-600 hover:text-teal-700"
                >
                  + New invoice
                </Link>
              }
            />
            {invoices.length === 0 ? (
              <EmptyState title="No invoices yet" />
            ) : (
              <ul className="divide-y divide-slate-50">
                {invoices.map((inv) => (
                  <li
                    key={inv.id}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div>
                      <Link
                        href={`/admin/billing/${inv.id}`}
                        className="text-sm font-medium text-navy-900 hover:text-teal-700"
                      >
                        {inv.number || `Invoice ${inv.id.slice(0, 8)}`}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {money(inv.total_cents)}
                      </p>
                    </div>
                    <InvoiceBadge status={inv.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="self-start">
          <CardHeader title="Contact" />
          <div className="space-y-3 p-5 text-sm">
            <a
              href={`mailto:${customer.email}`}
              className="flex items-center gap-2 text-slate-600 hover:text-teal-700"
            >
              <MailIcon className="h-4 w-4" />
              {customer.email}
            </a>
            {customer.phone && (
              <a
                href={`tel:${customer.phone}`}
                className="flex items-center gap-2 text-slate-600 hover:text-teal-700"
              >
                <PhoneIcon className="h-4 w-4" />
                {customer.phone}
              </a>
            )}
            {customer.notes && (
              <div className="rounded-lg bg-slate-50 p-3 text-slate-600">
                {customer.notes}
              </div>
            )}
            {customer.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {customer.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
