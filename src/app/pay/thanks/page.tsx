import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Payment received — Dr. Shiny",
  robots: { index: false, follow: false },
};

export default function PaymentThanksPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-navy-900 px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-navy-850 p-8 text-center shadow-soft">
        <span className="font-display text-2xl font-extrabold tracking-wide text-white">
          DR. SHINY
        </span>
        <h1 className="mt-6 text-xl font-semibold text-white">Thank you!</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/65">
          Your payment is being processed. You&rsquo;ll receive a receipt from
          Square by email shortly. We appreciate your business — see you next
          time for that showroom shine.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex items-center justify-center rounded-full bg-teal-500 px-7 py-3 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-teal-400"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
