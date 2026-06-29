/**
 * Admin: create and update invoices (manual billing — no payment processor).
 *
 *  POST  { customerId?, bookingId?, lineItems[], taxCents?, dueAt?, notes? }
 *        → create a draft invoice with line items and computed totals.
 *  PATCH { id, status? }
 *        → change status (draft → sent → void). "paid" is derived from payments.
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { upsertCustomerForBooking } from "@/lib/admin-data";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import type { InvoiceStatus } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type LineInput = { description: string; quantity: number; unitCents: number };
type CustomerInput = { name: string; email: string; phone: string };

function parseLineItems(raw: unknown): LineInput[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => {
      const o = (r ?? {}) as Record<string, unknown>;
      const description =
        typeof o.description === "string" ? o.description.trim() : "";
      const quantity = Math.max(1, Math.round(Number(o.quantity) || 1));
      const unitCents = Math.round(Number(o.unitCents) || 0);
      return { description, quantity, unitCents };
    })
    .filter((li) => li.description && li.unitCents >= 0);
}

function parseCustomer(raw: unknown): CustomerInput | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const name = typeof o.name === "string" ? o.name.trim() : "";
  const email =
    typeof o.email === "string" ? o.email.trim().toLowerCase() : "";
  const phone = typeof o.phone === "string" ? o.phone.trim() : "";
  if (!email) return null;
  return { name, email, phone };
}

/** "DS-20260621-3F2A" style human invoice number. */
function makeInvoiceNumber(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(16).slice(2, 6).toUpperCase();
  return `DS-${stamp}-${rand}`;
}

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

  let customerId =
    typeof body.customerId === "string" && body.customerId ? body.customerId : null;
  const bookingId =
    typeof body.bookingId === "string" && body.bookingId ? body.bookingId : null;
  const customer = parseCustomer(body.customer);
  const lineItems = parseLineItems(body.lineItems);
  const taxCents = Math.max(0, Math.round(Number(body.taxCents) || 0));
  const dueAt = typeof body.dueAt === "string" && body.dueAt ? body.dueAt : null;
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";

  if (lineItems.length === 0) {
    return NextResponse.json(
      { error: "Add at least one line item." },
      { status: 400 },
    );
  }

  const subtotalCents = lineItems.reduce(
    (sum, li) => sum + li.unitCents * li.quantity,
    0,
  );
  const totalCents = subtotalCents + taxCents;

  const supabase = getSupabase();

  if (!customerId && customer) {
    customerId = await upsertCustomerForBooking({
      email: customer.email,
      name: customer.name,
      phone: customer.phone,
    });
    if (!customerId) {
      return NextResponse.json(
        { error: "Could not create customer." },
        { status: 500 },
      );
    }
  }

  if (!customerId && !bookingId) {
    return NextResponse.json(
      { error: "Add a customer email for this invoice." },
      { status: 400 },
    );
  }

  const { data: invoice, error } = await supabase
    .from("invoices")
    .insert({
      customer_id: customerId,
      booking_id: bookingId,
      number: makeInvoiceNumber(),
      status: "draft",
      subtotal_cents: subtotalCents,
      tax_cents: taxCents,
      total_cents: totalCents,
      amount_paid_cents: 0,
      currency: "CAD",
      due_at: dueAt,
      notes: notes || null,
    })
    .select("id")
    .single();

  if (error || !invoice) {
    console.error("invoice insert failed", error);
    return NextResponse.json({ error: "Could not create invoice." }, { status: 500 });
  }

  const invoiceId = invoice.id as string;

  const { error: liErr } = await supabase.from("invoice_line_items").insert(
    lineItems.map((li) => ({
      invoice_id: invoiceId,
      description: li.description,
      quantity: li.quantity,
      unit_cents: li.unitCents,
      amount_cents: li.unitCents * li.quantity,
    })),
  );
  if (liErr) {
    console.error("line item insert failed", liErr);
    // Roll back the invoice so we don't leave an empty shell.
    await supabase.from("invoices").delete().eq("id", invoiceId);
    return NextResponse.json(
      { error: "Could not save line items." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, id: invoiceId });
}

export async function PATCH(request: Request) {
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
  const status = body.status as InvoiceStatus | undefined;
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  if (!status || !["draft", "sent", "paid", "void"].includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const patch: Record<string, unknown> = { status };
  if (status === "sent") patch.issued_at = new Date().toISOString();
  if (status === "void") patch.paid_at = null;

  const { error } = await getSupabase().from("invoices").update(patch).eq("id", id);
  if (error) {
    console.error("invoice update failed", error);
    return NextResponse.json({ error: "Could not update invoice." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
