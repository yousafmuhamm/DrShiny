import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { CheckCircleIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Booking update",
  robots: { index: false, follow: false },
};

type Outcome = {
  title: string;
  body: string;
  tone: "good" | "neutral" | "bad";
};

const outcomes: Record<string, Outcome> = {
  confirmed: {
    title: "Booking confirmed",
    body: "The customer's card has been charged and a confirmation email is on its way to them. See you at the appointment!",
    tone: "good",
  },
  declined: {
    title: "Booking declined",
    body: "The authorization hold has been released — the customer was not charged — and we've let them know to pick another time.",
    tone: "neutral",
  },
  authorized: {
    title: "Card authorized",
    body: "The card is on hold but not yet charged. Check your inbox for the approval email to confirm or decline this booking.",
    tone: "neutral",
  },
  error: {
    title: "Something went wrong",
    body: "This link may have expired or already been used. Open the most recent approval email, or contact support if the issue persists.",
    tone: "bad",
  },
};

export default async function BookingResultPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "error" } = await searchParams;
  const outcome = outcomes[status] ?? outcomes.error;

  const ring =
    outcome.tone === "good"
      ? "bg-teal-500/15 text-teal-400"
      : outcome.tone === "bad"
        ? "bg-red-500/15 text-red-400"
        : "bg-white/10 text-white/70";

  return (
    <main className="bg-droplets grid min-h-screen place-items-center bg-navy-900 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-navy-850 p-8 text-center shadow-2xl shadow-black/40">
        <Link href="/" aria-label="Dr. Shiny home" className="inline-block">
          <Logo />
        </Link>
        <span className={`mx-auto mt-8 grid h-16 w-16 place-items-center rounded-full ${ring}`}>
          <CheckCircleIcon className="h-9 w-9" />
        </span>
        <h1 className="font-display mt-5 text-2xl font-extrabold uppercase text-white">
          {outcome.title}
        </h1>
        <p className="mt-3 text-white/70">{outcome.body}</p>
        <Link
          href="/"
          className="font-display mt-7 inline-flex items-center justify-center rounded-full bg-teal-500 px-7 py-3 text-sm font-semibold uppercase tracking-wide text-white transition-all hover:-translate-y-0.5 hover:bg-teal-400"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
