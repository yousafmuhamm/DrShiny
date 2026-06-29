/**
 * Admin: email an invoice to the customer and mark it "sent".
 *
 *  POST { id }
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getInvoiceDetail } from "@/lib/admin-data";
import {
  createAndStoreInvoicePaymentLink,
  invoiceOutstandingCents,
} from "@/lib/invoice-payment-link";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { squareConfigured } from "@/lib/square";
import { sendInvoiceEmail, type EmailInvoice } from "@/lib/email";
import { formatUtcWhen } from "@/lib/admin-format";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  const detail = await getInvoiceDetail(id);
  if (!detail) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  const email = detail.customer?.email || detail.booking?.email;
  if (!email) {
    return NextResponse.json(
      { error: "This invoice has no customer email." },
      { status: 400 },
    );
  }

  let payUrl = detail.invoice.square_payment_link_url || undefined;
  let cardWarning: string | undefined;
  const outstanding = invoiceOutstandingCents(detail);
  if (
    squareConfigured &&
    !payUrl &&
    outstanding > 0 &&
    detail.invoice.status !== "paid" &&
    detail.invoice.status !== "void"
  ) {
    try {
      const link = await createAndStoreInvoicePaymentLink(detail);
      payUrl = link.url;
    } catch (err) {
      cardWarning =
        err instanceof Error ? err.message : "Could not create card payment link.";
      console.error("invoice card link creation failed", err);
    }
  }

  const invoice: EmailInvoice = {
    number: detail.invoice.number || `INV-${detail.invoice.id.slice(0, 8)}`,
    customerName: detail.customer?.name || detail.booking?.name || "there",
    customerEmail: email,
    lineItems: detail.lineItems.map((li) => ({
      description: li.description,
      quantity: li.quantity,
      unitCents: li.unit_cents,
      amountCents: li.amount_cents,
    })),
    subtotalCents: detail.invoice.subtotal_cents,
    taxCents: detail.invoice.tax_cents,
    totalCents: detail.invoice.total_cents,
    amountPaidCents: detail.invoice.amount_paid_cents,
    payUrl,
    dueLabel: detail.invoice.due_at
      ? formatUtcWhen(detail.invoice.due_at)
      : undefined,
    notes: detail.invoice.notes || undefined,
  };

  try {
    await sendInvoiceEmail({ invoice });
  } catch (err) {
    console.error("invoice email failed", err);
    return NextResponse.json(
      { error: "Could not send the email. Try again." },
      { status: 500 },
    );
  }

  // Mark as sent (don't downgrade a paid invoice).
  if (detail.invoice.status === "draft") {
    await getSupabase()
      .from("invoices")
      .update({ status: "sent", issued_at: new Date().toISOString() })
      .eq("id", id);
  }

  return NextResponse.json({
    ok: true,
    cardLinkIncluded: Boolean(payUrl),
    warning: cardWarning,
  });
}
