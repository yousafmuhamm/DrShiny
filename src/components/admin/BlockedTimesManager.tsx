"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { availableDates, formatDate } from "@/lib/booking";

type BlockItem = { id: string; label: string; reason: string | null };

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function BlockedTimesManager({
  initial,
}: {
  initial: BlockItem[];
}) {
  const router = useRouter();
  const dates = availableDates();
  const [date, setDate] = useState(dates[0]);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toMinutes(v: string): number {
    const [h, m] = v.split(":").map(Number);
    return h * 60 + m;
  }

  async function add() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/blocked-times", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          startMinutes: toMinutes(start),
          endMinutes: toMinutes(end),
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save block.");
        setBusy(false);
        return;
      }
      setReason("");
      router.refresh();
      setBusy(false);
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/blocked-times", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not remove block.");
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {initial.length > 0 ? (
        <ul className="divide-y divide-slate-50">
          {initial.map((b) => (
            <li
              key={b.id}
              className="flex items-center justify-between py-2 text-sm"
            >
              <div>
                <p className="font-medium text-navy-900">{b.label}</p>
                {b.reason && (
                  <p className="text-xs text-slate-400">{b.reason}</p>
                )}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => remove(b.id)}
                className="rounded-md px-2 py-1 text-xs font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">No upcoming blocks.</p>
      )}

      <div className="space-y-3 border-t border-slate-100 pt-4">
        <div>
          <label className={fieldLabel}>Date</label>
          <select
            className={input}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          >
            {dates.map((d) => (
              <option key={d} value={d}>
                {formatDate(d)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={fieldLabel}>From</label>
            <input
              type="time"
              step={1800}
              className={input}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>
          <div>
            <label className={fieldLabel}>To</label>
            <input
              type="time"
              step={1800}
              className={input}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={fieldLabel}>Reason (optional)</label>
          <input
            className={input}
            value={reason}
            placeholder="Day off, holiday…"
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="button"
          onClick={add}
          disabled={busy}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50"
        >
          {busy ? "Saving…" : "Block this time"}
        </button>
      </div>
    </div>
  );
}
