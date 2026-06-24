/**
 * Admin: generate a Square hosted payment link for an invoice and email it to
 * the customer. The amount is taken server-side from the invoice's outstanding
 * balance — never from the client. The invoice is only marked PAID later, by the
 * signature-verified Square webhook (/api/square/webhook).
 *
 *  POST { id }   // invoice id
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getInvoiceDetail } from "@/lib/admin-data";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { createPaymentLink, squareConfigured } from "@/lib/square";
import { sendPaymentLinkEmail } from "@/lib/email";
import { baseUrl } from "@/lib/urls";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }
  if (!squareConfigured) {
    return NextResponse.json(
      { error: "Square is not configured. Add the SQUARE_* env vars." },
      { status: 503 },
    );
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

  const { invoice } = detail;
  if (invoice.status === "void") {
    return NextResponse.json({ error: "Invoice is void." }, { status: 409 });
  }
  if (invoice.status === "paid") {
    return NextResponse.json({ error: "Invoice is already paid." }, { status: 409 });
  }

  // Server-side amount. Charge the outstanding balance.
  const outstanding = invoice.total_cents - invoice.amount_paid_cents;
  if (outstanding <= 0) {
    return NextResponse.json({ error: "Nothing left to pay." }, { status: 409 });
  }

  const email = detail.customer?.email || detail.booking?.email || "";
  if (!email) {
    return NextResponse.json(
      { error: "This invoice has no customer email." },
      { status: 400 },
    );
  }

  const number = invoice.number || `INV-${invoice.id.slice(0, 8)}`;
  const customerName =
    detail.customer?.name || detail.booking?.name || "Customer";

  let link;
  try {
    link = await createPaymentLink({
      // Including the amount means a fresh link is issued if the balance changed.
      idempotencyKey: `inv_${invoice.id}_${outstanding}`,
      name: `Dr. Shiny — Invoice ${number}`,
      amountCents: outstanding,
      currency: invoice.currency || "CAD",
      buyerEmail: email,
      redirectUrl: `${baseUrl()}/pay/thanks`,
      note: `Invoice ${number}`,
    });
  } catch (err) {
    console.error("square payment link failed", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create payment link." },
      { status: 502 },
    );
  }

  // Persist the link + Square order id so the webhook can match the payment.
  const { error: updErr } = await getSupabase()
    .from("invoices")
    .update({
      square_payment_link_id: link.id,
      square_payment_link_url: link.url,
      square_order_id: link.orderId,
      status: invoice.status === "draft" ? "sent" : invoice.status,
      issued_at: invoice.issued_at || new Date().toISOString(),
    })
    .eq("id", invoice.id);
  if (updErr) {
    console.error("invoice square update failed", updErr);
  }

  try {
    await sendPaymentLinkEmail({
      customerName,
      customerEmail: email,
      invoiceNumber: number,
      totalCents: outstanding,
      payUrl: link.url,
    });
  } catch (err) {
    console.error("payment link email failed", err);
    // The link exists and is saved; surface a soft warning but don't 500.
    return NextResponse.json({
      ok: true,
      url: link.url,
      emailed: false,
      warning: "Link created but the email failed to send. Copy it manually.",
    });
  }

  return NextResponse.json({ ok: true, url: link.url, emailed: true });
}
