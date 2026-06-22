/**
 * Server-only email helpers (Resend). When RESEND_API_KEY is missing, emails
 * are logged to the server console (demo mode) so the full flow stays testable.
 */
import { Resend } from "resend";
import { formatMoney, minutesToLabel } from "@/lib/booking";

export const emailConfigured = Boolean(process.env.RESEND_API_KEY);

const FROM = process.env.RESEND_FROM || "Dr. Shiny <onboarding@resend.dev>";
const OWNER = process.env.OWNER_EMAIL || "owner@example.com";

let cached: Resend | null = null;
function getResend(): Resend {
  if (!cached) cached = new Resend(process.env.RESEND_API_KEY);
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
      `\n📧 [demo email] → ${to}\n   Subject: ${subject}\n   (set RESEND_API_KEY to send for real)\n   ${text}` +
        (attachments?.length
          ? `\n   Attachments: ${attachments.map((a) => a.filename).join(", ")}`
          : "") +
        "\n",
    );
    return;
  }
  await getResend().emails.send({
    from: FROM,
    to,
    subject,
    html,
    replyTo,
    attachments: attachments?.map((a) => ({
      filename: a.filename,
      content: Buffer.from(a.content).toString("base64"),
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
  lineItems: { description: string; quantity: number; amountCents: number }[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  amountPaidCents: number;
  dueLabel?: string;
  notes?: string;
};

function invoiceTable(inv: EmailInvoice): string {
  const rows = inv.lineItems
    .map(
      (li) =>
        `<tr><td style="color:#fff;padding:6px 0;font-size:14px">${esc(li.description)}${
          li.quantity > 1 ? ` ×${li.quantity}` : ""
        }</td><td style="color:#fff;padding:6px 0;font-size:14px;text-align:right">${formatMoney(
          li.amountCents,
        )}</td></tr>`,
    )
    .join("");
  const totalRow = (k: string, v: string, accent = false) =>
    `<tr><td style="color:${
      accent ? TEAL : "rgba(255,255,255,.55)"
    };padding:4px 0;font-size:14px;${
      accent ? "font-weight:700" : ""
    }">${k}</td><td style="color:${
      accent ? TEAL : "#fff"
    };padding:4px 0;font-size:14px;text-align:right;${
      accent ? "font-weight:700" : ""
    }">${v}</td></tr>`;
  const outstanding = inv.totalCents - inv.amountPaidCents;
  return `
  <table style="width:100%;border-collapse:collapse;margin:8px 0 8px">${rows}</table>
  <table style="width:100%;border-collapse:collapse;margin:0 0 16px;border-top:1px solid rgba(255,255,255,.08);padding-top:8px">
    ${totalRow("Subtotal", formatMoney(inv.subtotalCents))}
    ${inv.taxCents ? totalRow("Tax", formatMoney(inv.taxCents)) : ""}
    ${totalRow("Total", formatMoney(inv.totalCents))}
    ${inv.amountPaidCents ? totalRow("Paid", `-${formatMoney(inv.amountPaidCents)}`) : ""}
    ${totalRow("Amount due", formatMoney(outstanding), true)}
  </table>`;
}

/** Customer: an invoice for completed work. */
export async function sendInvoiceEmail(args: { invoice: EmailInvoice }) {
  const inv = args.invoice;
  const first = inv.customerName.split(" ")[0] || "there";
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      Hi ${esc(first)}, here's your invoice <strong style="color:#fff">${esc(inv.number)}</strong> from Dr. Shiny.
      ${inv.dueLabel ? `Payment is due by <strong style="color:#fff">${esc(inv.dueLabel)}</strong>.` : ""}
    </p>
    ${invoiceTable(inv)}
    ${
      inv.notes
        ? `<p style="color:rgba(255,255,255,.55);font-size:13px;margin:0 0 8px">${esc(inv.notes)}</p>`
        : ""
    }
    <p style="color:rgba(255,255,255,.55);font-size:13px;margin:0">We accept cash, e-transfer, and card. Reply to this email with any questions.</p>`;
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
      <strong style="color:${TEAL}">${formatMoney(args.totalCents)}</strong>. You can pay
      securely online using the button below.
    </p>
    <a href="${encodeURI(args.payUrl)}"
       style="display:inline-block;background:${TEAL};color:#06222a;font-weight:700;font-size:15px;text-decoration:none;padding:13px 26px;border-radius:10px;margin:4px 0 20px">
      Pay ${formatMoney(args.totalCents)} now
    </a>
    <p style="color:rgba(255,255,255,.45);font-size:12px;line-height:1.5;margin:0">
      Payment is processed securely by Square — we never see or store your card details.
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

export { OWNER as OWNER_EMAIL };
