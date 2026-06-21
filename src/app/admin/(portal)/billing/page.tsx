import type { Metadata } from "next";
import Link from "next/link";
import { listInvoices } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { money } from "@/lib/admin-format";
import {
  Card,
  EmptyState,
  InvoiceBadge,
  PageTitle,
  StatCard,
} from "@/components/admin/ui";

export const metadata: Metadata = { title: "Billing" };
export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const invoices = supabaseConfigured ? await listInvoices() : [];

  const outstanding = invoices
    .filter((i) => i.status === "sent")
    .reduce((sum, i) => sum + (i.total_cents - i.amount_paid_cents), 0);
  const collected = invoices.reduce(
    (sum, i) => sum + i.amount_paid_cents,
    0,
  );
  const draftCount = invoices.filter((i) => i.status === "draft").length;

  return (
    <div>
      <PageTitle
        title="Billing"
        subtitle="Manual invoices and recorded payments."
        action={
          <Link
            href="/admin/billing/new"
            className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400"
          >
            + New invoice
          </Link>
        }
      />

      {!supabaseConfigured ? (
        <Card>
          <EmptyState
            title="Database not connected"
            hint="Set your Supabase env vars to use billing."
          />
        </Card>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Outstanding"
              value={money(outstanding)}
              accent={outstanding > 0}
              hint="Sent, awaiting payment"
            />
            <StatCard label="Collected" value={money(collected)} />
            <StatCard label="Drafts" value={draftCount} />
          </div>

          <Card>
            {invoices.length === 0 ? (
              <EmptyState
                title="No invoices yet"
                hint="Create one from a booking or a customer profile."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="px-5 py-3 font-semibold">Invoice</th>
                      <th className="px-5 py-3 font-semibold">Customer</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Total</th>
                      <th className="px-5 py-3 text-right font-semibold">Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <Link
                            href={`/admin/billing/${inv.id}`}
                            className="font-medium text-navy-900 hover:text-teal-700"
                          >
                            {inv.number || `INV-${inv.id.slice(0, 8)}`}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {inv.customer?.name || inv.customer?.email || "—"}
                        </td>
                        <td className="px-5 py-3">
                          <InvoiceBadge status={inv.status} />
                        </td>
                        <td className="px-5 py-3 text-right font-medium text-navy-900">
                          {money(inv.total_cents)}
                        </td>
                        <td className="px-5 py-3 text-right text-slate-600">
                          {money(inv.amount_paid_cents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
