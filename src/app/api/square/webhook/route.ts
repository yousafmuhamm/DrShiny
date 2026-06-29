/**
 * Square webhook — the ONLY place an invoice is marked paid via Square.
 *
 * This route is intentionally PUBLIC (Square posts server-to-server, no session)
 * but is gated by an HMAC signature check — never trust the browser redirect.
 *
 * Flow: verify signature on the raw body → on a COMPLETED payment, find our
 * invoice by square_order_id, confirm the amount/currency match, then record the
 * payment idempotently (keyed on square_payment_id) and mark the invoice paid.
 *
 * Configure in Square Dashboard → Webhooks with the events:
 *   payment.created, payment.updated
 */
import { NextResponse } from "next/server";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import type { InvoiceRow } from "@/lib/supabase";
import { verifySquareSignature } from "@/lib/square";
import { sendPaymentReceivedEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  // Read the RAW body — the signature is computed over the exact bytes.
  const rawBody = await request.text();
  const signature = request.headers.get("x-square-hmacsha256-signature");

  if (!verifySquareSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  if (!supabaseConfigured) {
    // Acknowledge so Square doesn't retry forever against a misconfigured env.
    return NextResponse.json({ ok: true });
  }

  let event: {
    type?: string;
    data?: { object?: { payment?: SquarePayment } };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const payment = event?.data?.object?.payment;
  // Only act on a fully captured payment.
  if (!payment || payment.status !== "COMPLETED") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const orderId = payment.order_id;
  const paymentId = payment.id;
  if (!orderId || !paymentId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const supabase = getSupabase();

  const { data: invoice } = await supabase
    .from("invoices")
    .select("*")
    .eq("square_order_id", orderId)
    .maybeSingle<InvoiceRow>();

  if (!invoice) {
    // Not one of ours (or order not linked) — acknowledge and move on.
    return NextResponse.json({ ok: true, ignored: true });
  }

  // Idempotency: if this exact Square payment was already applied, no-op.
  if (invoice.square_payment_id === paymentId || invoice.status === "paid") {
    return NextResponse.json({ ok: true, alreadyApplied: true });
  }

  // Amount/currency integrity — confirm Square charged what we expected.
  const paidCents = payment.amount_money?.amount ?? 0;
  const paidCurrency = payment.amount_money?.currency ?? "";
  const expected = invoice.total_cents - invoice.amount_paid_cents;
  if (paidCurrency !== (invoice.currency || "CAD") || paidCents < expected) {
    console.error("square amount mismatch", {
      invoice: invoice.id,
      expected,
      paidCents,
      paidCurrency,
    });
    // Record nothing automatically; flag for manual review.
    return NextResponse.json({ ok: true, mismatch: true });
  }

  // Record the payment row.
  const { error: payErr } = await supabase.from("payments").insert({
    invoice_id: invoice.id,
    amount_cents: paidCents,
    method: payment.source_type === "GIFT_CARD" ? "gift_card" : "card",
    note: `Square payment ${paymentId}`,
  });
  if (payErr) {
    console.error("square payment insert failed", payErr);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }

  const newPaid = invoice.amount_paid_cents + paidCents;
  const { error: updErr } = await supabase
    .from("invoices")
    .update({
      amount_paid_cents: newPaid,
      status: "paid",
      paid_at: new Date().toISOString(),
      square_payment_id: paymentId,
    })
    .eq("id", invoice.id);
  if (updErr) {
    console.error("square invoice update failed", updErr);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }

  // Add to the customer's lifetime spend (once), mirroring the manual flow.
  let customer: { lifetime_spend_cents: number; email: string; name: string | null } | null =
    null;
  if (invoice.customer_id) {
    const { data: c } = await supabase
      .from("customers")
      .select("lifetime_spend_cents, email, name")
      .eq("id", invoice.customer_id)
      .maybeSingle<{
        lifetime_spend_cents: number;
        email: string;
        name: string | null;
      }>();
    customer = c ?? null;
    await supabase
      .from("customers")
      .update({
        lifetime_spend_cents: (c?.lifetime_spend_cents ?? 0) + invoice.total_cents,
      })
      .eq("id", invoice.customer_id);
  }

  // Send the customer a receipt. Email failures must not fail the webhook —
  // the payment is already recorded; Square should not retry over a mail error.
  if (customer?.email) {
    try {
      await sendPaymentReceivedEmail({
        customerName: customer.name || "there",
        customerEmail: customer.email,
        invoiceNumber: invoice.number || invoice.id,
        amountCents: paidCents,
      });
    } catch (err) {
      console.error("payment-received email failed", err);
    }
  }

  return NextResponse.json({ ok: true, applied: true });
}

type SquarePayment = {
  id?: string;
  status?: string;
  order_id?: string;
  source_type?: string;
  amount_money?: { amount?: number; currency?: string };
};
