/**
 * Admin: record a manual payment against an invoice. Updates the invoice's paid
 * total; when fully paid, marks it paid and adds the amount to the customer's
 * lifetime spend.
 *
 *  POST { invoiceId, amountCents, method, note? }
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import type { InvoiceRow, PaymentMethod } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const METHODS: PaymentMethod[] = [
  "cash",
  "etransfer",
  "card",
  "gift_card",
  "voucher",
  "other",
];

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

  const invoiceId = typeof body.invoiceId === "string" ? body.invoiceId : "";
  const amountCents = Math.round(Number(body.amountCents) || 0);
  const method = (
    METHODS.includes(body.method as PaymentMethod) ? body.method : "other"
  ) as PaymentMethod;
  const note = typeof body.note === "string" ? body.note.trim() : "";

  if (!invoiceId) {
    return NextResponse.json({ error: "Missing invoice id." }, { status: 400 });
  }
  if (amountCents <= 0) {
    return NextResponse.json(
      { error: "Payment amount must be positive." },
      { status: 400 },
    );
  }

  const supabase = getSupabase();

  const { data: invoice, error: loadErr } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .maybeSingle<InvoiceRow>();
  if (loadErr || !invoice) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }
  if (invoice.status === "void") {
    return NextResponse.json(
      { error: "Can't record a payment on a void invoice." },
      { status: 409 },
    );
  }

  const { error: payErr } = await supabase.from("payments").insert({
    invoice_id: invoiceId,
    amount_cents: amountCents,
    method,
    note: note || null,
  });
  if (payErr) {
    console.error("payment insert failed", payErr);
    return NextResponse.json({ error: "Could not record payment." }, { status: 500 });
  }

  const newPaid = invoice.amount_paid_cents + amountCents;
  const fullyPaid = newPaid >= invoice.total_cents;
  const wasPaid = invoice.status === "paid";

  const { error: updErr } = await supabase
    .from("invoices")
    .update({
      amount_paid_cents: newPaid,
      status: fullyPaid ? "paid" : invoice.status === "draft" ? "sent" : invoice.status,
      paid_at: fullyPaid ? new Date().toISOString() : invoice.paid_at,
    })
    .eq("id", invoiceId);
  if (updErr) {
    console.error("invoice paid-total update failed", updErr);
  }

  // When an invoice transitions to fully paid, add its total to the customer's
  // lifetime spend (once).
  if (fullyPaid && !wasPaid && invoice.customer_id) {
    const { data: c } = await supabase
      .from("customers")
      .select("lifetime_spend_cents")
      .eq("id", invoice.customer_id)
      .maybeSingle<{ lifetime_spend_cents: number }>();
    await supabase
      .from("customers")
      .update({
        lifetime_spend_cents:
          (c?.lifetime_spend_cents ?? 0) + invoice.total_cents,
      })
      .eq("id", invoice.customer_id);
  }

  return NextResponse.json({ ok: true, fullyPaid });
}
