/**
 * Admin: generate a Square hosted invoice link and email it to
 * the customer. The amount is taken server-side from the invoice's outstanding
 * balance — never from the client. Until Square webhooks are configured, the
 * invoice still needs to be marked paid manually after Square checkout succeeds.
 *
 *  POST { id }   // invoice id
 */
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getInvoiceDetail } from "@/lib/admin-data";
import { createAndStoreInvoicePaymentLink } from "@/lib/invoice-payment-link";
import { supabaseConfigured } from "@/lib/supabase";
import {
  missingSquarePaymentEnv,
  squareConfigured,
} from "@/lib/square";
import { sendPaymentLinkEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }
  if (!squareConfigured) {
    const missing = missingSquarePaymentEnv();
    return NextResponse.json(
      {
        error: `Square is not configured. Missing: ${missing.join(", ")}.`,
      },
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

  let link;
  try {
    link = await createAndStoreInvoicePaymentLink(detail);
  } catch (err) {
    console.error("square payment link failed", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create payment link." },
      { status: 502 },
    );
  }

  try {
    await sendPaymentLinkEmail({
      customerName: link.customerName,
      customerEmail: link.email,
      invoiceNumber: link.invoiceNumber,
      totalCents: link.outstandingCents,
      payUrl: link.url,
    });
  } catch (err) {
    console.error("payment link email failed", err);
    // The link exists and is saved; surface a soft warning but don't 500.
    return NextResponse.json({
      ok: true,
      url: link.url,
      emailed: false,
    warning: "Square invoice created but the email failed to send. Copy it manually.",
    });
  }

  return NextResponse.json({ ok: true, url: link.url, emailed: true });
}
