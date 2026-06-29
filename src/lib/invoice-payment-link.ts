import { getInvoiceDetail, type InvoiceDetail } from "@/lib/admin-data";
import { getSupabase } from "@/lib/supabase";
import { createSquareInvoiceLink } from "@/lib/square";

export type InvoicePaymentLink = {
  url: string;
  email: string;
  customerName: string;
  invoiceNumber: string;
  outstandingCents: number;
};

export function invoiceOutstandingCents(detail: InvoiceDetail): number {
  return detail.invoice.total_cents - detail.invoice.amount_paid_cents;
}

export function invoiceRecipient(detail: InvoiceDetail): {
  email: string;
  customerName: string;
  invoiceNumber: string;
} {
  return {
    email: detail.customer?.email || detail.booking?.email || "",
    customerName: detail.customer?.name || detail.booking?.name || "Customer",
    invoiceNumber:
      detail.invoice.number || `INV-${detail.invoice.id.slice(0, 8)}`,
  };
}

export async function createAndStoreInvoicePaymentLink(
  detailOrId: InvoiceDetail | string,
): Promise<InvoicePaymentLink> {
  const detail =
    typeof detailOrId === "string"
      ? await getInvoiceDetail(detailOrId)
      : detailOrId;
  if (!detail) throw new Error("Invoice not found.");

  const { invoice } = detail;
  if (invoice.status === "void") throw new Error("Invoice is void.");
  if (invoice.status === "paid") throw new Error("Invoice is already paid.");

  const outstandingCents = invoiceOutstandingCents(detail);
  if (outstandingCents <= 0) throw new Error("Nothing left to pay.");

  const { email, customerName, invoiceNumber } = invoiceRecipient(detail);
  if (!email) throw new Error("This invoice has no customer email.");

  const dueDate = invoice.due_at
    ? new Date(invoice.due_at).toISOString().slice(0, 10)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const link = await createSquareInvoiceLink({
    idempotencyKey: `inv_${invoice.id}_${outstandingCents}`,
    invoiceNumber,
    customerName,
    customerEmail: email,
    amountCents: outstandingCents,
    currency: invoice.currency || "CAD",
    dueDate,
    description: `Payment for Dr. Shiny invoice ${invoiceNumber}`,
  });

  const { error } = await getSupabase()
    .from("invoices")
    .update({
      square_payment_link_id: link.id,
      square_payment_link_url: link.url,
      square_order_id: link.orderId,
      status: invoice.status === "draft" ? "sent" : invoice.status,
      issued_at: invoice.issued_at || new Date().toISOString(),
    })
    .eq("id", invoice.id);
  if (error) {
    console.error("invoice square update failed", error);
  }

  return {
    url: link.url,
    email,
    customerName,
    invoiceNumber,
    outstandingCents,
  };
}
