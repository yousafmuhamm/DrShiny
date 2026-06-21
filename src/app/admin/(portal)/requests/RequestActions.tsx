"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function RequestActions({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [working, setWorking] = useState<null | "approve" | "decline">(null);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function act(action: "approve" | "decline") {
    setError(null);
    setWorking(action);
    try {
      const res = await fetch("/api/admin/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: bookingId,
          action,
          reason: action === "decline" ? reason : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        setWorking(null);
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setError("Network error. Please try again.");
      setWorking(null);
    }
  }

  const busy = working !== null || pending;

  if (declining) {
    return (
      <div className="space-y-2">
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          placeholder="Optional message to the customer (e.g. that time just filled up)…"
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => act("decline")}
            disabled={busy}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {working === "decline" ? "Declining…" : "Confirm decline"}
          </button>
          <button
            type="button"
            onClick={() => {
              setDeclining(false);
              setError(null);
            }}
            disabled={busy}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-500 hover:text-navy-900"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => act("approve")}
          disabled={busy}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50"
        >
          {working === "approve" ? "Approving…" : "Approve"}
        </button>
        <button
          type="button"
          onClick={() => setDeclining(true)}
          disabled={busy}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-red-300 hover:text-red-600 disabled:opacity-50"
        >
          Decline
        </button>
      </div>
    </div>
  );
}
