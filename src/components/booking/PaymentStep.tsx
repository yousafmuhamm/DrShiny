"use client";

import { useEffect, useRef, useState } from "react";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { formatMoney, type BookingDraft } from "@/lib/booking";

// Only a real publishable key (pk_...) may go to Stripe.js. Guard against a
// secret/restricted key (sk_/rk_) being pasted here — that would both fail and,
// since this is a NEXT_PUBLIC_ var, leak the secret into the browser bundle.
const rawKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim();
const publishableKey = rawKey?.startsWith("pk_") ? rawKey : undefined;
const keyLooksWrong = Boolean(rawKey) && !publishableKey;

let stripePromise: Promise<Stripe | null> | null = null;
function getStripePromise() {
  if (!publishableKey) return null;
  if (!stripePromise) stripePromise = loadStripe(publishableKey);
  return stripePromise;
}

const appearance = {
  theme: "stripe" as const,
  variables: {
    colorPrimary: "#1fb6c9",
    colorText: "#0a1620",
    borderRadius: "10px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
};

type Created = {
  intentId: string;
  clientSecret: string | null;
  demo: boolean;
  amountCents: number;
};

export default function PaymentStep({
  draft,
  amountCents,
  onAuthorized,
}: {
  draft: BookingDraft;
  amountCents: number;
  onAuthorized: () => void;
}) {
  const [created, setCreated] = useState<Created | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requested = useRef(false);

  // Create the authorization (manual-capture PaymentIntent) once on mount.
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    (async () => {
      try {
        const res = await fetch("/api/booking/create-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not start payment.");
        setCreated(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    })();
  }, [draft]);

  if (error) {
    return <PayError message={error} />;
  }
  if (!created) {
    return <PayLoading />;
  }

  // Demo mode (no Stripe keys configured server-side): simulate authorization.
  if (created.demo || !created.clientSecret) {
    return (
      <DemoPay
        intentId={created.intentId}
        amountCents={amountCents}
        onAuthorized={onAuthorized}
      />
    );
  }

  const promise = getStripePromise();
  if (!promise) {
    return (
      <PayError
        message={
          keyLooksWrong
            ? "Your NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY must start with “pk_”. It looks like a secret key (sk_/rk_) was pasted there — replace it with your publishable key and restart the dev server."
            : "Stripe publishable key is missing. Set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (pk_…) in .env.local and restart the dev server."
        }
      />
    );
  }

  return (
    <Elements
      stripe={promise}
      options={{ clientSecret: created.clientSecret, appearance }}
    >
      <CardForm
        intentId={created.intentId}
        amountCents={amountCents}
        onAuthorized={onAuthorized}
      />
    </Elements>
  );
}

function CardForm({
  intentId,
  amountCents,
  onAuthorized,
}: {
  intentId: string;
  amountCents: number;
  onAuthorized: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${window.location.origin}/book/result?status=authorized`,
      },
    });

    if (confirmError) {
      setError(confirmError.message || "Card authorization failed.");
      setSubmitting(false);
      return;
    }
    // Manual capture: a successful auth lands in `requires_capture`.
    if (paymentIntent && paymentIntent.status === "requires_capture") {
      await notifyAuthorized(intentId);
      onAuthorized();
      return;
    }
    setError(`Unexpected payment status: ${paymentIntent?.status ?? "unknown"}`);
    setSubmitting(false);
  }

  return (
    <div>
      <PingNote amountCents={amountCents} />
      <PaymentElement options={{ layout: "tabs" }} />
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button
        type="button"
        onClick={handlePay}
        disabled={!stripe || submitting}
        className="font-display mt-5 inline-flex w-full items-center justify-center rounded-full bg-teal-500 px-7 py-3.5 text-sm font-semibold uppercase tracking-wide text-white shadow-lg shadow-teal-500/25 transition-all hover:-translate-y-0.5 hover:bg-teal-400 disabled:pointer-events-none disabled:opacity-60 sm:text-base"
      >
        {submitting ? "Authorizing…" : `Authorize ${formatMoney(amountCents)}`}
      </button>
    </div>
  );
}

function DemoPay({
  intentId,
  amountCents,
  onAuthorized,
}: {
  intentId: string;
  amountCents: number;
  onAuthorized: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoPay() {
    setSubmitting(true);
    setError(null);
    try {
      await notifyAuthorized(intentId);
      onAuthorized();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
        <p className="font-semibold">Demo mode — Stripe isn&rsquo;t configured.</p>
        <p className="mt-1">
          No real card is collected or charged. Click below to simulate a
          successful card authorization and trigger the owner-approval email.
        </p>
      </div>
      <PingNote amountCents={amountCents} />
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button
        type="button"
        onClick={handleDemoPay}
        disabled={submitting}
        className="font-display mt-2 inline-flex w-full items-center justify-center rounded-full bg-teal-500 px-7 py-3.5 text-sm font-semibold uppercase tracking-wide text-white shadow-lg shadow-teal-500/25 transition-all hover:-translate-y-0.5 hover:bg-teal-400 disabled:pointer-events-none disabled:opacity-60 sm:text-base"
      >
        {submitting
          ? "Authorizing…"
          : `Authorize ${formatMoney(amountCents)} (demo)`}
      </button>
    </div>
  );
}

async function notifyAuthorized(intentId: string) {
  const res = await fetch("/api/booking/authorized", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ intentId }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Could not notify the owner.");
  }
}

function PingNote({ amountCents }: { amountCents: number }) {
  return (
    <p className="my-4 text-sm text-navy-900/60">
      Your card is <strong className="text-navy-900">authorized for </strong>
      {formatMoney(amountCents)}
      {" now "}— you&rsquo;re only charged once the owner confirms your time.
    </p>
  );
}

function PayLoading() {
  return (
    <div className="flex items-center gap-3 py-8 text-navy-900/60">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
      Preparing secure payment…
    </div>
  );
}

function PayError({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {message}
    </div>
  );
}
