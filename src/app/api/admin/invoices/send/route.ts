/**
 * Admin: email an invoice to the customer and mark it "sent".
 *
 *  POST { id }
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getInvoiceDetail } from "@/lib/admin-data";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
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

  const invoice: EmailInvoice = {
    number: detail.invoice.number || `INV-${detail.invoice.id.slice(0, 8)}`,
    customerName: detail.customer?.name || detail.booking?.name || "there",
    customerEmail: email,
    lineItems: detail.lineItems.map((li) => ({
      description: li.description,
      quantity: li.quantity,
      amountCents: li.amount_cents,
    })),
    subtotalCents: detail.invoice.subtotal_cents,
    taxCents: detail.invoice.tax_cents,
    totalCents: detail.invoice.total_cents,
    amountPaidCents: detail.invoice.amount_paid_cents,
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

  return NextResponse.json({ ok: true });
}
