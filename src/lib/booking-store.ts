/**
 * Server-only unified booking operations. Uses real Stripe PaymentIntents when
 * configured; otherwise falls back to an in-memory demo store so the whole
 * authorize → approve → capture flow still works end to end without keys.
 */
import { getStripe, stripeConfigured } from "@/lib/stripe-server";
import type { BookingMetadata } from "@/lib/booking";

export type BookingView = {
  amountCents: number;
  metadata: BookingMetadata;
  status: string; // "requires_capture" | "succeeded" | "canceled" | ...
};

type DemoRecord = BookingView;
const globalRef = globalThis as unknown as {
  __dsDemoBookings?: Map<string, DemoRecord>;
};
const demoStore = (globalRef.__dsDemoBookings ??= new Map<string, DemoRecord>());

const isDemoId = (id: string) => id.startsWith("demo_");

function asMetadata(meta: Record<string, string>): BookingMetadata {
  return meta as unknown as BookingMetadata;
}

/** Create a manual-capture authorization (card held, not charged). */
export async function createAuthorization(input: {
  amountCents: number;
  metadata: BookingMetadata;
}): Promise<{ intentId: string; clientSecret: string | null; demo: boolean }> {
  if (stripeConfigured) {
    const pi = await getStripe().paymentIntents.create({
      amount: input.amountCents,
      currency: "cad",
      capture_method: "manual",
      // Card explicitly: it supports manual capture + CAD without depending on
      // which automatic payment methods are enabled in the Stripe dashboard.
      payment_method_types: ["card"],
      description: `${input.metadata.tierName} (${input.metadata.vehicle}) — ${input.metadata.date} ${input.metadata.slot}`,
      receipt_email: input.metadata.email,
      metadata: { ...input.metadata },
    });
    return { intentId: pi.id, clientSecret: pi.client_secret, demo: false };
  }
  const intentId = `demo_${Math.random().toString(36).slice(2, 10)}`;
  demoStore.set(intentId, {
    amountCents: input.amountCents,
    metadata: input.metadata,
    status: "requires_capture",
  });
  return { intentId, clientSecret: null, demo: true };
}

/** Mark a demo authorization as authorized (no-op for real Stripe). */
export function markDemoAuthorized(intentId: string) {
  const r = demoStore.get(intentId);
  if (r) r.status = "requires_capture";
}

export async function getBooking(intentId: string): Promise<BookingView | null> {
  if (isDemoId(intentId)) {
    return demoStore.get(intentId) ?? null;
  }
  if (!stripeConfigured) return null;
  const pi = await getStripe().paymentIntents.retrieve(intentId);
  return {
    amountCents: pi.amount,
    metadata: asMetadata(pi.metadata),
    status: pi.status,
  };
}

/** Capture (charge) the held authorization. */
export async function captureBooking(
  intentId: string,
): Promise<BookingView | null> {
  if (isDemoId(intentId)) {
    const r = demoStore.get(intentId);
    if (!r) return null;
    r.status = "succeeded";
    return r;
  }
  const pi = await getStripe().paymentIntents.capture(intentId);
  return {
    amountCents: pi.amount_received || pi.amount,
    metadata: asMetadata(pi.metadata),
    status: pi.status,
  };
}

/** Cancel the authorization, releasing the hold (no charge). */
export async function cancelBooking(
  intentId: string,
): Promise<BookingView | null> {
  if (isDemoId(intentId)) {
    const r = demoStore.get(intentId);
    if (!r) return null;
    r.status = "canceled";
    return r;
  }
  const pi = await getStripe().paymentIntents.cancel(intentId);
  return {
    amountCents: pi.amount,
    metadata: asMetadata(pi.metadata),
    status: pi.status,
  };
}
