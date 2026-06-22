/**
 * Server-only Square helpers (REST via fetch — no SDK dependency).
 *
 * We use Square's hosted Payment Links: Square renders the card page, so card
 * data never touches our server (PCI SAQ-A). Payment confirmation must come from
 * the signature-verified webhook — never from the browser success redirect.
 *
 * Required env (all server-only, never NEXT_PUBLIC_):
 *   SQUARE_ACCESS_TOKEN          — access token for the chosen environment
 *   SQUARE_ENVIRONMENT           — "sandbox" | "production"
 *   SQUARE_LOCATION_ID           — the location to attribute payments to
 *   SQUARE_WEBHOOK_SIGNATURE_KEY — to verify incoming webhooks
 *   SQUARE_WEBHOOK_URL           — the exact notification URL set in Square
 */
import crypto from "crypto";

const SQUARE_VERSION = "2025-01-23";

export const squareConfigured = Boolean(
  process.env.SQUARE_ACCESS_TOKEN && process.env.SQUARE_LOCATION_ID,
);

function baseUrl(): string {
  return process.env.SQUARE_ENVIRONMENT === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";
}

export type PaymentLink = {
  id: string;
  url: string;
  orderId: string | null;
};

/**
 * Create a hosted "quick pay" payment link for a fixed amount. The amount is
 * always set server-side from our own invoice — never from client input.
 */
export async function createPaymentLink(args: {
  /** Stable key (e.g. invoice id + total) so retries don't create duplicates. */
  idempotencyKey: string;
  name: string;
  amountCents: number;
  currency: string;
  buyerEmail?: string;
  redirectUrl?: string;
  note?: string;
}): Promise<PaymentLink> {
  if (!squareConfigured) {
    throw new Error("Square is not configured.");
  }

  const res = await fetch(`${baseUrl()}/v2/online-checkout/payment-links`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Square-Version": SQUARE_VERSION,
      Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      idempotency_key: args.idempotencyKey.slice(0, 192),
      quick_pay: {
        name: args.name,
        price_money: {
          amount: args.amountCents,
          currency: args.currency,
        },
        location_id: process.env.SQUARE_LOCATION_ID,
      },
      checkout_options: args.redirectUrl
        ? { redirect_url: args.redirectUrl, ask_for_shipping_address: false }
        : { ask_for_shipping_address: false },
      pre_populated_data: args.buyerEmail
        ? { buyer_email: args.buyerEmail }
        : undefined,
      payment_note: args.note?.slice(0, 500),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.payment_link?.url) {
    const detail =
      data?.errors?.[0]?.detail || `Square error (HTTP ${res.status})`;
    throw new Error(detail);
  }

  return {
    id: data.payment_link.id,
    url: data.payment_link.url,
    orderId: data.payment_link.order_id ?? null,
  };
}

/**
 * Verify a Square webhook signature. Square computes
 *   HMAC-SHA256(signatureKey, notificationUrl + rawBody)  → base64
 * and sends it in the `x-square-hmacsha256-signature` header. Compare in
 * constant time against our own computation. Pass the RAW request body.
 */
export function verifySquareSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const key = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const url = process.env.SQUARE_WEBHOOK_URL;
  if (!key || !url || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", key)
    .update(url + rawBody)
    .digest("base64");

  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
