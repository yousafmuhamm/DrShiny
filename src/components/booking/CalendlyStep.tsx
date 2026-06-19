"use client";

import { useEffect, useRef, useState } from "react";
import type { ScheduledEvent } from "@/lib/booking";

const CALENDLY_URL = process.env.NEXT_PUBLIC_CALENDLY_URL?.trim();
const WIDGET_SRC = "https://assets.calendly.com/assets/external/widget.js";

/**
 * Append theming params so the widget blends with the light wizard card.
 * Returns null if the value isn't a usable https URL (e.g. a token pasted by
 * mistake) so the page shows a setup notice instead of crashing.
 */
function themedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !u.hostname.includes("calendly.com")) {
      return null;
    }
    u.searchParams.set("hide_gdpr_banner", "1");
    u.searchParams.set("primary_color", "1fb6c9");
    u.searchParams.set("text_color", "0a1620");
    u.searchParams.set("background_color", "ffffff");
    return u.toString();
  } catch {
    return null;
  }
}

const WIDGET_URL = themedUrl(CALENDLY_URL);

function loadWidgetScript(): Promise<void> {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${WIDGET_SRC}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = WIDGET_SRC;
    s.async = true;
    s.onload = () => resolve();
    document.body.appendChild(s);
  });
}

export default function CalendlyStep({
  onScheduled,
  prefill,
}: {
  onScheduled: (e: ScheduledEvent) => void;
  prefill?: { name?: string; email?: string };
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  // Mount the inline widget.
  useEffect(() => {
    if (!WIDGET_URL || !containerRef.current) return;
    let cancelled = false;
    (async () => {
      await loadWidgetScript();
      if (cancelled || !containerRef.current) return;
      // @ts-expect-error — Calendly is attached to window by the widget script.
      window.Calendly?.initInlineWidget({
        url: WIDGET_URL,
        parentElement: containerRef.current,
        prefill: prefill ?? {},
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [prefill]);

  // Listen for the "event scheduled" postMessage from the widget.
  useEffect(() => {
    async function onMessage(e: MessageEvent) {
      const data = e.data as { event?: string; payload?: Record<string, { uri?: string }> };
      if (
        typeof data !== "object" ||
        data?.event !== "calendly.event_scheduled" ||
        handled.current
      ) {
        return;
      }
      handled.current = true;
      const eventUri = data.payload?.event?.uri ?? "";
      const inviteeUri = data.payload?.invitee?.uri ?? "";
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/booking/calendly-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventUri, inviteeUri }),
        });
        const info = await res.json();
        onScheduled({
          eventUri,
          inviteeUri,
          date: info.date ?? "",
          slot: info.slot ?? "Scheduled via Calendly",
          name: info.name,
          email: info.email,
        });
      } catch {
        // Even if detail lookup fails, the booking was made — proceed.
        onScheduled({
          eventUri,
          inviteeUri,
          date: "",
          slot: "Scheduled via Calendly",
        });
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onScheduled]);

  if (!WIDGET_URL) {
    return (
      <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-800">
        <p className="font-semibold">
          {CALENDLY_URL
            ? "That Calendly value doesn't look right."
            : "Calendly isn't configured yet."}
        </p>
        <p className="mt-1">
          Set{" "}
          <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_CALENDLY_URL</code>{" "}
          in <code className="rounded bg-amber-100 px-1">.env.local</code> to your
          full scheduling link (e.g.{" "}
          <code className="rounded bg-amber-100 px-1">
            https://calendly.com/yourname/car-detailing
          </code>
          ) — not your API token — then restart the dev server.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-5">
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-navy-900/10 bg-white">
        <div ref={containerRef} style={{ minWidth: "280px", height: "660px" }} />
      </div>
      {busy && (
        <p className="mt-3 flex items-center gap-2 text-sm text-navy-900/60">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
          Saving your time slot…
        </p>
      )}
    </div>
  );
}
