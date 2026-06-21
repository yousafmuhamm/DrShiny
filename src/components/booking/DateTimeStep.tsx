"use client";

import { useEffect, useState } from "react";
import { availableDates, formatDate } from "@/lib/booking";

type Slot = { startMinutes: number; label: string; available: boolean };

export type DateTimeValue = { date: string; startMinutes: number | null };

type DateTimeStepProps = {
  tierId: string;
  addonIds: string[];
  value: DateTimeValue;
  onChange: (value: DateTimeValue) => void;
};

export default function DateTimeStep({
  tierId,
  addonIds,
  value,
  onChange,
}: DateTimeStepProps) {
  const dates = availableDates();
  const { date, startMinutes } = value;
  const addonsKey = addonIds.join(",");

  // The request we want to be showing results for.
  const requestKey = date && tierId ? `${date}|${tierId}|${addonsKey}` : "";

  // Availability results, tagged with the request key they belong to. Loading
  // is derived by comparing the wanted key against the loaded one — this keeps
  // all state writes inside async callbacks (no synchronous setState in effect).
  const [result, setResult] = useState<{
    key: string;
    slots: Slot[];
    error: string | null;
  }>({ key: "", slots: [], error: null });

  useEffect(() => {
    if (!requestKey) return;

    const controller = new AbortController();
    let cancelled = false;
    const params = new URLSearchParams({ date, service: tierId });
    if (addonsKey) params.set("addons", addonsKey);

    fetch(`/api/booking/availability?${params.toString()}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load times.");
        return data as { slots: Slot[] };
      })
      .then((data) => {
        if (!cancelled) setResult({ key: requestKey, slots: data.slots, error: null });
      })
      .catch((err) => {
        if (err.name === "AbortError" || cancelled) return;
        setResult({ key: requestKey, slots: [], error: err.message });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [requestKey, date, tierId, addonsKey]);

  const loaded = result.key === requestKey;
  const loading = Boolean(requestKey) && !loaded;
  const slots = loaded ? result.slots : [];
  const error = loaded ? result.error : null;

  // If the currently-selected start isn't in the freshly-loaded slots, drop it.
  const selectionInvalid =
    startMinutes != null &&
    slots.length > 0 &&
    !slots.some((s) => s.startMinutes === startMinutes && s.available);
  useEffect(() => {
    if (selectionInvalid) onChange({ date, startMinutes: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionInvalid]);

  const anyAvailable = slots.some((s) => s.available);

  return (
    <div className="mt-5">
      {/* Date chips */}
      <p className="mb-2 text-sm font-medium text-navy-900/80">Choose a date</p>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {dates.map((d) => {
          const selected = d === date;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onChange({ date: d, startMinutes: null })}
              aria-pressed={selected}
              className={`shrink-0 rounded-xl border px-4 py-2.5 text-center text-sm transition-colors ${
                selected
                  ? "border-teal-500 bg-teal-500 text-white shadow"
                  : "border-navy-900/10 bg-white text-navy-900/75 hover:border-teal-500/50"
              }`}
            >
              <span className="block font-display text-xs font-bold uppercase tracking-wide">
                {formatDate(d)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Time slots */}
      <div className="mt-5">
        <p className="mb-2 text-sm font-medium text-navy-900/80">
          Choose a start time
        </p>

        {!date ? (
          <p className="rounded-xl bg-white p-4 text-sm text-navy-900/55 ring-1 ring-navy-900/10">
            Pick a date to see available times.
          </p>
        ) : loading ? (
          <p className="rounded-xl bg-white p-4 text-sm text-navy-900/55 ring-1 ring-navy-900/10">
            Loading available times…
          </p>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </p>
        ) : !anyAvailable ? (
          <p className="rounded-xl bg-white p-4 text-sm text-navy-900/55 ring-1 ring-navy-900/10">
            Fully booked — try another day.
          </p>
        ) : (
          <div
            role="radiogroup"
            aria-label="Available start times"
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {slots.map((slot) => {
              const selected = slot.startMinutes === startMinutes;
              return (
                <button
                  key={slot.startMinutes}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={!slot.available}
                  onClick={() =>
                    onChange({ date, startMinutes: slot.startMinutes })
                  }
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                    !slot.available
                      ? "cursor-not-allowed border-navy-900/5 bg-navy-900/5 text-navy-900/30 line-through"
                      : selected
                        ? "border-teal-500 bg-teal-500 text-white shadow"
                        : "border-navy-900/10 bg-white text-navy-900/80 hover:border-teal-500/50"
                  }`}
                  title={slot.available ? undefined : "Already booked"}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
