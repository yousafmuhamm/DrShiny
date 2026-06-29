import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getInvoiceDetail } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import { missingSquarePaymentEnv, squareConfigured } from "@/lib/square";
import { formatUtcWhen, money } from "@/lib/admin-format";
import {
  Card,
  CardHeader,
  EmptyState,
  InvoiceBadge,
  PageTitle,
} from "@/components/admin/ui";
import InvoiceActions from "@/components/admin/InvoiceActions";

export const metadata: Metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";

const METHOD_LABEL: Record<string, string> = {
  cash: "Cash",
  etransfer: "E-transfer",
  card: "Card",
  gift_card: "Gift card",
  voucher: "Voucher",
  other: "Other",
};

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!supabaseConfigured) notFound();
  const detail = await getInvoiceDetail(id);
  if (!detail) notFound();

  const { invoice, customer, booking, lineItems, payments } = detail;
  const outstanding = invoice.total_cents - invoice.amount_paid_cents;
  const customerName = customer?.name || booking?.name || "—";
  const customerEmail = customer?.email || booking?.email || "";

  return (
    <div>
      <PageTitle
        title={invoice.number || `Invoice ${invoice.id.slice(0, 8)}`}
        subtitle={customerName}
        action={
          <div className="flex items-center gap-3 print:hidden">
            <Link
              href="/admin/billing"
              className="text-sm font-semibold text-slate-500 hover:text-navy-900"
            >
              ← Back
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Invoice"
            action={<InvoiceBadge status={invoice.status} />}
          />
          <div className="p-5">
            <div className="mb-4 flex flex-wrap justify-between gap-4 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Billed to
                </p>
                <p className="mt-0.5 font-medium text-navy-900">
                  {customerName}
                </p>
                {customerEmail && (
                  <p className="text-slate-500">{customerEmail}</p>
                )}
              </div>
              <div className="text-right">
                {invoice.issued_at && (
                  <p className="text-slate-500">
                    Issued {formatUtcWhen(invoice.issued_at)}
                  </p>
                )}
                {invoice.due_at && (
                  <p className="text-slate-500">
                    Due {formatUtcWhen(invoice.due_at)}
                  </p>
                )}
              </div>
            </div>

            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="py-2 font-semibold">Description</th>
                  <th className="py-2 text-center font-semibold">Qty</th>
                  <th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {lineItems.map((li) => (
                  <tr key={li.id}>
                    <td className="py-2 text-navy-900">{li.description}</td>
                    <td className="py-2 text-center text-slate-500">
                      {li.quantity}
                    </td>
                    <td className="py-2 text-right text-navy-900">
                      {money(li.amount_cents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1 border-t border-slate-100 pt-4 text-sm">
              <Row label="Subtotal" value={money(invoice.subtotal_cents)} />
              {invoice.tax_cents > 0 && (
                <Row label="Tax" value={money(invoice.tax_cents)} />
              )}
              <div className="flex items-center justify-between font-semibold text-navy-900">
                <span>Total</span>
                <span>{money(invoice.total_cents)}</span>
              </div>
              {invoice.amount_paid_cents > 0 && (
                <Row
                  label="Paid"
                  value={`-${money(invoice.amount_paid_cents)}`}
                />
              )}
              <div className="flex items-center justify-between border-t border-slate-100 pt-1 font-display text-base font-extrabold text-teal-600">
                <span>Amount due</span>
                <span>{money(outstanding)}</span>
              </div>
            </div>

            {invoice.notes && (
              <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                {invoice.notes}
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-6 print:hidden">
          <Card>
            <CardHeader title="Actions" />
            <div className="p-5">
              <InvoiceActions
                invoiceId={invoice.id}
                status={invoice.status}
                outstandingCents={outstanding}
                hasEmail={Boolean(customerEmail)}
                squareEnabled={squareConfigured}
                missingSquareEnv={missingSquarePaymentEnv()}
                paymentLinkUrl={invoice.square_payment_link_url}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Payments" />
            {payments.length === 0 ? (
              <EmptyState title="No payments yet" />
            ) : (
              <ul className="divide-y divide-slate-50">
                {payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between px-5 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-navy-900">
                        {money(p.amount_cents)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {METHOD_LABEL[p.method] ?? p.method} ·{" "}
                        {formatUtcWhen(p.received_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-slate-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
