"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  availableDates,
  formatDate,
} from "@/lib/booking";
import type { BookingRow } from "@/lib/supabase";

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";
const primaryBtn =
  "w-full rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50";
const darkBtn =
  "w-full rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-850 disabled:opacity-50";
const ghostBtn =
  "w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-teal-300";

type Panel = "none" | "decline" | "reschedule";

export default function BookingActions({ booking }: { booking: BookingRow }) {
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>("none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reschedule fields.
  const [date, setDate] = useState(availableDates()[0] ?? "");
  const [startMinutes, setStartMinutes] = useState<number | null>(null);
  const [notify, setNotify] = useState(true);

  // Decline reason.
  const [reason, setReason] = useState("");

  async function call(
    method: string,
    url: string,
    body: Record<string, unknown>,
  ) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        setBusy(false);
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
      return false;
    }
  }

  const isPending = booking.status === "pending";
  const isConfirmed = booking.status === "confirmed";

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}

      {isPending && panel === "none" && (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              call("POST", "/api/admin/requests", {
                id: booking.id,
                action: "approve",
              })
            }
            className={primaryBtn}
          >
            {busy ? "Approving…" : "Approve request"}
          </button>
          <button
            type="button"
            onClick={() => setPanel("decline")}
            className={ghostBtn}
          >
            Decline
          </button>
        </>
      )}

      {isPending && panel === "decline" && (
        <div className="space-y-2">
          <label className={fieldLabel}>Reason (optional, emailed)</label>
          <textarea
            rows={3}
            className={input}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="We're fully booked that day…"
          />
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const ok = await call("POST", "/api/admin/requests", {
                id: booking.id,
                action: "decline",
                reason,
              });
              if (ok) setPanel("none");
            }}
            className="w-full rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-400 disabled:opacity-50"
          >
            {busy ? "Declining…" : "Confirm decline"}
          </button>
          <button
            type="button"
            onClick={() => setPanel("none")}
            className={ghostBtn}
          >
            Back
          </button>
        </div>
      )}

      {isConfirmed && panel === "none" && (
        <>
          <button
            type="button"
            onClick={() => setPanel("reschedule")}
            className={darkBtn}
          >
            Reschedule
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm("Cancel this booking? The slot will be freed."))
                call("DELETE", "/api/admin/bookings", { id: booking.id });
            }}
            className={ghostBtn}
          >
            Cancel booking
          </button>
        </>
      )}

      {isConfirmed && panel === "reschedule" && (
        <div className="space-y-2">
          <div>
            <label className={fieldLabel}>New date</label>
            <select
              className={input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            >
              {availableDates().map((d) => (
                <option key={d} value={d}>
                  {formatDate(d)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={fieldLabel}>New start time</label>
            <input
              type="time"
              step={1800}
              className={input}
              onChange={(e) => {
                const [h, m] = e.target.value.split(":").map(Number);
                setStartMinutes(
                  Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null,
                );
              }}
            />
            <p className="mt-1 text-xs text-slate-400">
              Same duration is kept. Conflicts are rejected.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
              className="h-4 w-4 accent-teal-500"
            />
            Email the new time + invite
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (startMinutes == null) {
                setError("Pick a new start time.");
                return;
              }
              const ok = await call("PATCH", "/api/admin/bookings", {
                id: booking.id,
                date,
                startMinutes,
                notify,
              });
              if (ok) setPanel("none");
            }}
            className={primaryBtn}
          >
            {busy ? "Saving…" : "Confirm reschedule"}
          </button>
          <button
            type="button"
            onClick={() => setPanel("none")}
            className={ghostBtn}
          >
            Back
          </button>
        </div>
      )}

      {(booking.status === "declined" || booking.status === "cancelled") && (
        <p className="text-sm text-slate-400">
          This booking is {booking.status}. No actions available.
        </p>
      )}

      {/* Billing entry point — available once there's a customer to invoice. */}
      {booking.customer_id && booking.status !== "declined" && (
        <a
          href={`/admin/billing/new?booking=${booking.id}`}
          className="block rounded-lg border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-navy-900 hover:border-teal-300"
        >
          Create invoice
        </a>
      )}
    </div>
  );
}
