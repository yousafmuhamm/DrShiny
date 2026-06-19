/**
 * Server-only email helpers (Resend). When RESEND_API_KEY is missing, emails
 * are logged to the server console (demo mode) so the full flow stays testable.
 */
import { Resend } from "resend";
import { formatMoney, formatWhen, type BookingMetadata } from "@/lib/booking";

export const emailConfigured = Boolean(process.env.RESEND_API_KEY);

const FROM = process.env.RESEND_FROM || "Dr. Shiny <onboarding@resend.dev>";
const OWNER = process.env.OWNER_EMAIL || "owner@example.com";

let cached: Resend | null = null;
function getResend(): Resend {
  if (!cached) cached = new Resend(process.env.RESEND_API_KEY);
  return cached;
}

type SendArgs = { to: string; subject: string; html: string; replyTo?: string };

async function send({ to, subject, html, replyTo }: SendArgs) {
  if (!emailConfigured) {
    // Demo mode: surface the email — and any action links — in the server log.
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const text = html
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 400);
    console.log(
      `\n📧 [demo email] → ${to}\n   Subject: ${subject}\n   (set RESEND_API_KEY to send for real)\n   ${text}` +
        (links.length ? `\n   Links:\n     ${links.join("\n     ")}` : "") +
        "\n",
    );
    return;
  }
  await getResend().emails.send({ from: FROM, to, subject, html, replyTo });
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

function summaryTable(m: BookingMetadata, amountCents: number): string {
  const row = (k: string, v: string) =>
    `<tr><td style="color:rgba(255,255,255,.55);padding:6px 0;font-size:14px">${k}</td><td style="color:#fff;padding:6px 0;font-size:14px;text-align:right">${v}</td></tr>`;
  return `
  <table style="width:100%;border-collapse:collapse;margin:8px 0 20px">
    ${row("Service", `${m.tierName} (${m.vehicle})`)}
    ${row("When", formatWhen(m.date, m.slot))}
    ${row("Customer", m.name)}
    ${row("Phone", m.phone)}
    ${row("Address", m.address || "—")}
    ${m.notes ? row("Notes", m.notes) : ""}
    <tr><td style="color:${TEAL};padding:12px 0 0;font-size:15px;font-weight:700;border-top:1px solid rgba(255,255,255,.08)">Amount (on hold)</td><td style="color:${TEAL};padding:12px 0 0;font-size:15px;font-weight:700;text-align:right;border-top:1px solid rgba(255,255,255,.08)">${formatMoney(amountCents)}</td></tr>
  </table>`;
}

function pill(href: string, label: string, bg: string): string {
  return `<a href="${href}" style="display:inline-block;background:${bg};color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:999px">${label}</a>`;
}

// ── Public senders ──────────────────────────────────────────────────────────
export async function sendOwnerApprovalEmail(args: {
  metadata: BookingMetadata;
  amountCents: number;
  confirmUrl: string;
  declineUrl: string;
}) {
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      A new booking is requested. The customer's card is <strong style="color:#fff">authorized but not charged yet</strong>.
      Confirm to capture the payment, or decline to release the hold.
    </p>
    ${summaryTable(args.metadata, args.amountCents)}
    <div style="display:flex;gap:12px">
      ${pill(args.confirmUrl, "✓ Confirm &amp; charge", TEAL)}
      ${pill(args.declineUrl, "Decline", "#3a2330")}
    </div>`;
  await send({
    to: OWNER,
    replyTo: args.metadata.email,
    subject: `New booking — ${args.metadata.tierName} on ${formatWhen(args.metadata.date, args.metadata.slot)}`,
    html: shell("Confirm this booking?", body),
  });
}

export async function sendCustomerConfirmedEmail(args: {
  metadata: BookingMetadata;
  amountCents: number;
}) {
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      Good news, ${args.metadata.name.split(" ")[0]} — your booking is <strong style="color:${TEAL}">confirmed</strong>
      and your card has been charged. We'll see you then!
    </p>
    ${summaryTable(args.metadata, args.amountCents)}
    <p style="color:rgba(255,255,255,.55);font-size:13px;margin:0">Need to make a change? Just reply to this email.</p>`;
  await send({
    to: args.metadata.email,
    subject: `Booking confirmed — ${formatWhen(args.metadata.date, args.metadata.slot)}`,
    html: shell("You're booked in ✨", body),
  });
}

export async function sendCustomerDeclinedEmail(args: {
  metadata: BookingMetadata;
  amountCents: number;
}) {
  const body = `
    <p style="color:rgba(255,255,255,.75);font-size:14px;line-height:1.6;margin:0 0 4px">
      Hi ${args.metadata.name.split(" ")[0]}, unfortunately we can't make the requested time work, so
      your booking wasn't confirmed. <strong style="color:#fff">No charge was made</strong> — the hold on your card has been released.
    </p>
    ${summaryTable(args.metadata, args.amountCents)}
    <p style="color:rgba(255,255,255,.55);font-size:13px;margin:0">Please pick another time and we'll get you booked in.</p>`;
  await send({
    to: args.metadata.email,
    subject: `About your booking — ${formatWhen(args.metadata.date, args.metadata.slot)}`,
    html: shell("We couldn't confirm that time", body),
  });
}
