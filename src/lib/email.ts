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
    ${row("Customer", b.name)}
    ${row("Phone", b.phone)}
    ${b.address ? row("Address", b.address) : ""}
    ${b.notes ? row("Notes", b.notes) : ""}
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
      You're all set, ${first} — your booking is <strong style="color:${TEAL}">confirmed</strong>.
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

export { OWNER as OWNER_EMAIL };
