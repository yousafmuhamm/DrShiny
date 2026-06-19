/**
 * Server-only Stripe helpers. Never import this from a client component.
 *
 * Payments use manual capture (authorize now, charge later): the customer's
 * card is authorized at checkout, then the owner approves the time/date and the
 * authorization is captured — or cancelled to release the hold.
 */
import Stripe from "stripe";
import { createHmac, timingSafeEqual } from "node:crypto";

export const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

let cached: Stripe | null = null;

/** Lazily construct the Stripe client. Throws if not configured. */
export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  if (!cached) cached = new Stripe(process.env.STRIPE_SECRET_KEY);
  return cached;
}

const TOKEN_SECRET = process.env.BOOKING_TOKEN_SECRET || "dev-insecure-secret";

/** Sign a value so owner confirm/decline links can't be forged. */
export function signToken(value: string): string {
  return createHmac("sha256", TOKEN_SECRET).update(value).digest("hex");
}

export function verifyToken(value: string, token: string | null): boolean {
  if (!token) return false;
  const expected = Buffer.from(signToken(value));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function baseUrl(): string {
  return (
    process.env.BOOKING_BASE_URL?.replace(/\/$/, "") || "http://localhost:3000"
  );
}

/** Build the signed owner approval links for a PaymentIntent. */
export function ownerLinks(intentId: string) {
  const token = signToken(intentId);
  const q = `pi=${encodeURIComponent(intentId)}&token=${token}`;
  return {
    confirm: `${baseUrl()}/api/booking/confirm?${q}`,
    decline: `${baseUrl()}/api/booking/decline?${q}`,
  };
}
