/**
 * Server-only email helpers (Gmail SMTP via Nodemailer). When the Gmail
 * credentials are missing, emails are logged to the server console (demo mode)
 * so the full flow stays testable without sending anything.
 *
 * Setup: in the Google account that owns GMAIL_USER, enable 2-Step Verification,
 * then create an "App password" (Google Account → Security → App passwords) and
 * put the 16-character value in GMAIL_APP_PASSWORD. Gmail always sends as the
 * authenticated account, so the visible "from" address is GMAIL_USER; the
 * friendly display name comes from EMAIL_FROM_NAME.
 */
import nodemailer, { type Transporter } from "nodemailer";
import { formatMoney, minutesToLabel } from "@/lib/booking";

const GMAIL_USER = process.env.GMAIL_USER?.trim() || "";
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "") || "";

export const emailConfigured = Boolean(GMAIL_USER && GMAIL_APP_PASSWORD);

const FROM_NAME = process.env.EMAIL_FROM_NAME || "Dr. Shiny";
// Gmail forces the envelope sender to the authenticated mailbox, so the "from"
// address is always GMAIL_USER. Owner notifications default to that mailbox too.
const FROM = GMAIL_USER ? `${FROM_NAME} <${GMAIL_USER}>` : `${FROM_NAME}`;
const OWNER = process.env.OWNER_EMAIL || GMAIL_USER || "owner@example.com";

let cached: Transporter | null = null;
function getTransport(): Transporter {
  if (!cached) {
    cached = nodemailer.createTransport({
      service: "gmail",
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
    });
  }
  return cached;
}

/**
 * Escape user-supplied text before interpolating it into email HTML. Without
 * this, a customer's name/notes/address could inject markup or phishing links
 * into the owner's inbox and the confirmation emails. Apply to EVERY value that
 * originates from a booking form or the CRM.
 */
function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Attachment = { filename: string; content: string };

type SendArgs = {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Attachment[];
};

async function send({ to, subject, html, replyTo, attachments }: SendArgs) {
  if (!emailConfigured) {
    // Demo mode: surface the email (and any attachments) in the server log.
    const text = html
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 400);
    console.log(
      `\n📧 [demo email] → ${to}\n   Subject: ${subject}\n   (set GMAIL_USER + GMAIL_APP_PASSWORD to send for real)\n   ${text}` +
        (attachments?.length
          ? `\n   Attachments: ${attachments.map((a) => a.filename).join(", ")}`
          : "") +
        "\n",
    );
    return;
  }
  await getTransport().sendMail({
    from: FROM,
    to,
    subject,
    html,
    replyTo,
    attachments: attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
    })),
  });
}

// ── Branded shell ─────────────────────────────────────────────────────────
const NAVY = "#0a1620";
const TEAL = "#1fb6c9";

function shell(title: string, body: string): string {
  return `
  <div style="background:${NAVY};padding:32px 0;font-family:Helvetica,Arial,sans-serif">
    <div style="max-width:560px;margin:0 auto;background:#0d1c28;border:1px solid rgba(255,255,255,.08);border-radius:16px;overflow:hidden">
      <div style="padding:24px 28px;border-bottom:1px solid rgba(255,255,255,.08)">
        <span style="color:#fff;font-size:20px;font-weight:800;letter-spacing:.5px">DR. SHINY</span>
        <span style="color:${TEAL};font-size:11px;letter-spacing:3px;display:block;margin-top:2px">CAR WASH &amp; DETAILING</span>
      </div>
      <div style="padding:28px">
        <h1 style="color:#fff;font-size:20px;margin:0 0 16px">${title}</h1>
        ${body}
      </div>
    </div>
  </div>`;
}

/** Everything an email needs about a confirmed booking. */
export type EmailBooking = {
  serviceName: string;
  vehicleLabel: string;
  addonLabels: string[];
  locationLabel: string;
  /** "Tue, Jun 24, 9:00 AM" */
  whenLabel: string;
  durationMinutes: number;
  /** Estimate in cents and whether it's a "from" figure. */
  totalCents: number;
  totalIsEstimate: boolean;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes?: string;
};

function summaryTable(b: EmailBooking): string {
  const row = (k: string, v: string) =>
    `<tr><td style="color:rgba(255,255,255,.55);padding:6px 0;font-size:14px">${k}</td><td style="color:#fff;padding:6px 0;font-size:14px;text-align:right">${v}</td></tr>`;
  const total = b.totalIsEstimate
    ? `From ${formatMoney(b.totalCents)}`
    : formatMoney(b.totalCents);
  return `
  <table style="width:100%;border-collapse:collapse;margin:8px 0 20px">
    ${row("Service", `${b.serviceName} (${b.vehicleLabel})`)}
    ${b.addonLabels.length ? row("Add-ons", b.addonLabels.join(", ")) : ""}
    ${row("Location", b.locationLabel)}
    ${row("When", b.whenLabel)}
    ${row("Duration", minutesToLabel(b.durationMinutes))}
    ${row("Customer", esc(b.name))}
    ${row("Phone", esc(b.phone))}
    ${b.address ? row("Address", esc(b.address)) : ""}
    ${b.notes ? row("Notes", esc(b.notes)) : ""}
    <tr><td style="color:${TEAL};padding:12px 0 0;font-size:15px;font-weight:700;border-top:1px solid rgba(255,255,255,.08)">Estimated total</td><td style="color:${TEAL};padding:12px 0 0;font-size:15px;font-weight:700;text-align:right;border-top:1px solid rgba(255,255,255,.08)">${total}</td></tr>
  </table>
  <p style="color:rgba(255,255,255,.45);font-size:12px;margin:0 0 4px">Payment is collected in person once the job is complete.</p>`;
}

// ── Public senders ──────────────────────────────────────────────────────────

/** Lead notification to the owner, with a `.ics` calendar invite attached. */
export async function sendOwnerLeadEmail(args: {
  booking: EmailBooking;
  ics?: string;
}) {
  const b = args.booking;
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      A new appointment is <strong style="color:${TEAL}">confirmed</strong>. The time slot is reserved.
      Add the attached invite to your calendar.
    </p>
    ${summaryTable(b)}`;
  await send({
    to: OWNER,
    replyTo: b.email,
    subject: `New booking — ${b.serviceName} · ${b.whenLabel}`,
    html: shell("New booking confirmed", body),
    attachments: args.ics
      ? [{ filename: "booking.ics", content: args.ics }]
      : undefined,
  });
}

/** Friendly confirmation to the customer. */
export async function sendCustomerConfirmationEmail(args: {
  booking: EmailBooking;
  ics?: string;
}) {
  const b = args.booking;
  const first = b.name.split(" ")[0] || "there";
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      You're all set, ${esc(first)} — your booking is <strong style="color:${TEAL}">confirmed</strong>.
      We'll see you then. <strong style="color:#fff">No payment is needed now</strong> — it's collected
      in person once the job is complete and you're happy with the result.
    </p>
    ${summaryTable(b)}
    <p style="color:rgba(255,255,255,.55);font-size:13px;margin:0">Need to make a change? Just reply to this email.</p>`;
  await send({
    to: b.email,
    subject: `Booking confirmed — ${b.whenLabel}`,
    html: shell("You're booked in ✨", body),
    attachments: args.ics
      ? [{ filename: "booking.ics", content: args.ics }]
      : undefined,
  });
}

// ── Approval-flow senders ───────────────────────────────────────────────────

/** Customer: "we got your request" (sent when a pending booking is created). */
export async function sendCustomerRequestReceivedEmail(args: {
  booking: EmailBooking;
}) {
  const b = args.booking;
  const first = b.name.split(" ")[0] || "there";
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      Thanks, ${esc(first)} — we've received your booking request and it's
      <strong style="color:${TEAL}">pending review</strong>. We'll confirm your
      appointment shortly by email. Your preferred time is held while we review.
    </p>
    ${summaryTable(b)}
    <p style="color:rgba(255,255,255,.55);font-size:13px;margin:0">We'll be in touch soon. Reply to this email with any questions.</p>`;
  await send({
    to: b.email,
    subject: `Request received — ${b.whenLabel}`,
    html: shell("Request received", body),
  });
}

/** Owner: "new request awaiting your review" (no calendar invite until approved). */
export async function sendOwnerNewRequestEmail(args: { booking: EmailBooking }) {
  const b = args.booking;
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      A new booking request is <strong style="color:${TEAL}">awaiting review</strong>.
      Approve or decline it in the admin portal. The slot is held until you decide.
    </p>
    ${summaryTable(b)}
    <p style="color:rgba(255,255,255,.55);font-size:13px;margin:0">Open the Requests queue in the Dr. Shiny admin portal to respond.</p>`;
  await send({
    to: OWNER,
    replyTo: b.email,
    subject: `New request — ${b.serviceName} · ${b.whenLabel}`,
    html: shell("New booking request", body),
  });
}

/** Customer: their request was declined (optionally with a reason). */
export async function sendCustomerDeclinedEmail(args: {
  booking: EmailBooking;
  reason?: string;
}) {
  const b = args.booking;
  const first = b.name.split(" ")[0] || "there";
  const reasonBlock = args.reason
    ? `<p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 16px">${esc(args.reason)}</p>`
    : "";
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 12px">
      Hi ${esc(first)}, unfortunately we're unable to confirm your requested appointment
      for <strong style="color:#fff">${b.whenLabel}</strong>.
    </p>
    ${reasonBlock}
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      We'd love to find a time that works — just reply to this email or book another
      slot on our site and we'll get you in.
    </p>`;
  await send({
    to: b.email,
    replyTo: OWNER,
    subject: `About your booking request — ${b.whenLabel}`,
    html: shell("Booking request update", body),
  });
}

/** Customer: their confirmed booking was rescheduled to a new time. */
export async function sendCustomerRescheduledEmail(args: {
  booking: EmailBooking;
  ics?: string;
}) {
  const b = args.booking;
  const first = b.name.split(" ")[0] || "there";
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      Hi ${esc(first)}, your appointment has been <strong style="color:${TEAL}">rescheduled</strong>.
      Here are the updated details — the attached invite reflects the new time.
    </p>
    ${summaryTable(b)}
    <p style="color:rgba(255,255,255,.55);font-size:13px;margin:0">Need a different time? Just reply to this email.</p>`;
  await send({
    to: b.email,
    subject: `Appointment rescheduled — ${b.whenLabel}`,
    html: shell("Your appointment was rescheduled", body),
    attachments: args.ics
      ? [{ filename: "booking.ics", content: args.ics }]
      : undefined,
  });
}

/** Everything an invoice email needs. */
export type EmailInvoice = {
  number: string;
  customerName: string;
  customerEmail: string;
  lineItems: {
    description: string;
    quantity: number;
    /** Per-unit price in cents. */
    unitCents: number;
    /** Line total in cents (quantity × unit). */
    amountCents: number;
  }[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  amountPaidCents: number;
  payUrl?: string;
  dueLabel?: string;
  notes?: string;
};

function invoiceTable(inv: EmailInvoice): string {
  // Itemized rows: description (with per-unit price when qty > 1) + line total.
  const rows = inv.lineItems
    .map((li) => {
      const qtyNote =
        li.quantity > 1
          ? `<span style="color:rgba(255,255,255,.45);font-size:12px;display:block;margin-top:2px">${li.quantity} × ${formatMoney(
              li.unitCents,
            )}</span>`
          : "";
      return `<tr>
        <td style="color:#fff;padding:10px 0;font-size:14px;line-height:1.4;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:top">${esc(
          li.description,
        )}${qtyNote}</td>
        <td style="color:#fff;padding:10px 0;font-size:14px;text-align:right;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:top;white-space:nowrap">${formatMoney(
          li.amountCents,
        )}</td>
      </tr>`;
    })
    .join("");

  const totalRow = (k: string, v: string) =>
    `<tr><td style="color:rgba(255,255,255,.55);padding:5px 0;font-size:14px">${k}</td><td style="color:#fff;padding:5px 0;font-size:14px;text-align:right">${v}</td></tr>`;

  const outstanding = inv.totalCents - inv.amountPaidCents;
  const duePaid = outstanding <= 0;

  return `
  <table style="width:100%;border-collapse:collapse;margin:4px 0 0">
    <tr>
      <td style="color:${TEAL};padding:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;border-bottom:1px solid rgba(255,255,255,.12)">Item</td>
      <td style="color:${TEAL};padding:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;text-align:right;border-bottom:1px solid rgba(255,255,255,.12)">Amount</td>
    </tr>
    ${rows}
  </table>
  <table style="width:100%;border-collapse:collapse;margin:12px 0 0">
    ${totalRow("Subtotal", formatMoney(inv.subtotalCents))}
    ${inv.taxCents ? totalRow("Tax", formatMoney(inv.taxCents)) : ""}
    ${totalRow("Total", formatMoney(inv.totalCents))}
    ${inv.amountPaidCents ? totalRow("Paid", `−${formatMoney(inv.amountPaidCents)}`) : ""}
  </table>
  <table style="width:100%;border-collapse:collapse;margin:14px 0 0">
    <tr>
      <td style="padding:14px 16px;background:${
        duePaid ? "rgba(31,182,201,.12)" : "rgba(31,182,201,.16)"
      };border:1px solid rgba(31,182,201,.35);border-radius:12px">
        <table style="width:100%;border-collapse:collapse">
          <tr>
            <td style="color:#fff;font-size:15px;font-weight:800">${
              duePaid ? "Paid in full" : "Amount due"
            }</td>
            <td style="color:${TEAL};font-size:20px;font-weight:800;text-align:right">${formatMoney(
              duePaid ? inv.totalCents : outstanding,
            )}</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>`;
}

function paymentMethodsBlock(inv: EmailInvoice): string {
  const eTransferEmail = process.env.ETRANSFER_EMAIL || OWNER;
  const amountDue = inv.totalCents - inv.amountPaidCents;
  const methodCard = (title: string, value: string, detail: string) => `
    <div style="border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:14px 16px;background:rgba(255,255,255,.03)">
      <div style="color:#fff;font-size:14px;font-weight:700;margin-bottom:4px">${title}</div>
      <div style="color:${TEAL};font-size:15px;font-weight:800;margin-bottom:4px">${value}</div>
      <div style="color:rgba(255,255,255,.55);font-size:12px;line-height:1.5">${detail}</div>
    </div>`;

  return `
    <div style="margin:20px 0 0">
      <div style="color:#fff;font-size:15px;font-weight:800;margin:0 0 10px">Payment options</div>
      <div style="display:grid;gap:10px">
        ${methodCard(
          "Cash",
          "Pay in person",
          "Cash can be paid at pickup or once the detail is complete.",
        )}
        ${methodCard(
          "E-transfer",
          esc(eTransferEmail),
          `Send ${formatMoney(amountDue)} and include invoice ${esc(inv.number)} in the message.`,
        )}
      </div>
      ${
        inv.payUrl
          ? `<div style="margin-top:18px;padding-top:18px;border-top:1px solid rgba(255,255,255,.08)">
              <a href="${encodeURI(inv.payUrl)}"
                 style="display:block;background:${TEAL};color:#06222a;font-weight:800;font-size:15px;text-align:center;text-decoration:none;padding:14px 22px;border-radius:12px">
                Pay with Card or Gift Card
              </a>
              <p style="color:rgba(255,255,255,.45);font-size:12px;line-height:1.5;margin:10px 0 0">
                Credit cards, debit cards, and Square gift cards are processed securely on Square's hosted invoice page.
              </p>
            </div>`
          : `<p style="color:rgba(255,255,255,.45);font-size:12px;line-height:1.5;margin:14px 0 0">
              Prefer card or gift card? Reply to this email and we'll send a secure Square invoice link.
            </p>`
      }
    </div>`;
}

/** Customer: an invoice for completed work. */
export async function sendInvoiceEmail(args: { invoice: EmailInvoice }) {
  const inv = args.invoice;
  const first = inv.customerName.split(" ")[0] || "there";
  // Invoice meta: number + due date, shown as two columns above the line items.
  const metaCell = (label: string, value: string, alignRight = false) => `
    <td style="vertical-align:top${alignRight ? ";text-align:right" : ""}">
      <div style="color:rgba(255,255,255,.45);font-size:11px;letter-spacing:1px;text-transform:uppercase;margin:0 0 3px">${label}</div>
      <div style="color:#fff;font-size:14px;font-weight:700">${value}</div>
    </td>`;
  const meta = `
    <table style="width:100%;border-collapse:collapse;margin:4px 0 20px;padding:0">
      <tr>
        ${metaCell("Invoice", esc(inv.number))}
        ${inv.dueLabel ? metaCell("Due", esc(inv.dueLabel), true) : ""}
      </tr>
    </table>`;
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 16px">
      Hi ${esc(first)}, thanks for choosing Dr. Shiny. Here's the itemized invoice for your service${
        inv.dueLabel ? " — payment details are below." : "."
      }
    </p>
    ${meta}
    ${invoiceTable(inv)}
    ${
      inv.notes
        ? `<p style="color:rgba(255,255,255,.6);font-size:13px;line-height:1.6;margin:16px 0 0;padding:12px 14px;background:rgba(255,255,255,.03);border-radius:10px"><strong style="color:#fff">Note:</strong> ${esc(
            inv.notes,
          )}</p>`
        : ""
    }
    ${paymentMethodsBlock(inv)}
    <p style="color:rgba(255,255,255,.55);font-size:13px;line-height:1.6;margin:20px 0 0;padding-top:16px;border-top:1px solid rgba(255,255,255,.08)">Questions about this invoice? Just reply to this email — we're happy to help.</p>`;
  await send({
    to: inv.customerEmail,
    replyTo: OWNER,
    subject: `Invoice ${inv.number} — Dr. Shiny`,
    html: shell(`Invoice ${esc(inv.number)}`, body),
  });
}

/** Customer: a Square hosted payment link for a completed job. */
export async function sendPaymentLinkEmail(args: {
  customerName: string;
  customerEmail: string;
  invoiceNumber: string;
  totalCents: number;
  payUrl: string;
}) {
  const first = args.customerName.split(" ")[0] || "there";
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 16px">
      Hi ${esc(first)}, your detailing is complete — thank you for choosing Dr. Shiny!
      Your total for invoice <strong style="color:#fff">${esc(args.invoiceNumber)}</strong> is
      <strong style="color:${TEAL}">${formatMoney(args.totalCents)}</strong>. You can pay securely online using Square.
    </p>
    <a href="${encodeURI(args.payUrl)}"
       style="display:block;background:${TEAL};color:#06222a;font-weight:800;font-size:15px;text-align:center;text-decoration:none;padding:14px 22px;border-radius:12px;margin:4px 0 20px">
      Pay with Card or Gift Card
    </a>
    <p style="color:rgba(255,255,255,.45);font-size:12px;line-height:1.5;margin:0">
      We never see or store your payment details. Credit cards, debit cards, and Square gift cards are processed securely on Square's hosted invoice page.
      If the button doesn't work, copy and paste this link:<br/>
      <span style="color:rgba(255,255,255,.6);word-break:break-all">${esc(args.payUrl)}</span>
    </p>`;
  await send({
    to: args.customerEmail,
    replyTo: OWNER,
    subject: `Payment link for invoice ${args.invoiceNumber} — Dr. Shiny`,
    html: shell("Your payment link", body),
  });
}

/** Customer: receipt confirming a Square payment was received in full. */
export async function sendPaymentReceivedEmail(args: {
  customerName: string;
  customerEmail: string;
  invoiceNumber: string;
  amountCents: number;
}) {
  const first = args.customerName.split(" ")[0] || "there";
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 16px">
      Hi ${esc(first)}, we've received your payment of
      <strong style="color:${TEAL}">${formatMoney(args.amountCents)}</strong> for invoice
      <strong style="color:#fff">${esc(args.invoiceNumber)}</strong>. Your balance is now paid in full —
      thank you for choosing Dr. Shiny!
    </p>
    <p style="color:rgba(255,255,255,.55);font-size:13px;line-height:1.6;margin:0">
      This email is your receipt. Reply to it any time if you have a question about your invoice.
    </p>`;
  await send({
    to: args.customerEmail,
    replyTo: OWNER,
    subject: `Payment received — invoice ${args.invoiceNumber}`,
    html: shell("Payment received ✓", body),
  });
}

export { OWNER as OWNER_EMAIL };
