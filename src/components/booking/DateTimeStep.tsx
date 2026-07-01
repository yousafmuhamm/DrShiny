"use client";

import { useEffect, useMemo, useState } from "react";
import { availableDates, formatDate, toISODate } from "@/lib/booking";
import type { VehicleSize } from "@/lib/site";

type Slot = { startMinutes: number; label: string; available: boolean };

export type DateTimeValue = { date: string; startMinutes: number | null };

type DateTimeStepProps = {
  tierId: string;
  vehicle: VehicleSize;
  addonIds: string[];
  value: DateTimeValue;
  onChange: (value: DateTimeValue) => void;
};

export default function DateTimeStep({
  tierId,
  vehicle,
  addonIds,
  value,
  onChange,
}: DateTimeStepProps) {
  const dates = availableDates();
  const { date, startMinutes } = value;
  const addonsKey = addonIds.join(",");

  // The request we want to be showing results for. Vehicle is part of the key
  // because job duration (and therefore slot fit) varies by vehicle size.
  const requestKey =
    date && tierId ? `${date}|${tierId}|${vehicle}|${addonsKey}` : "";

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
    const params = new URLSearchParams({ date, service: tierId, vehicle });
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
  }, [requestKey, date, tierId, vehicle, addonsKey]);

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
      {/* Date calendar */}
      <p className="mb-2 text-sm font-medium text-navy-900/80">Choose a date</p>
      <CalendarPicker
        selected={date}
        bookable={dates}
        onSelect={(iso) => onChange({ date: iso, startMinutes: null })}
      />

      {/* Time slots */}
      <div className="mt-5">
        <p className="mb-2 text-sm font-medium text-navy-900/80">
          {date ? `Choose a start time · ${formatDate(date)}` : "Choose a start time"}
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

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const monthFmt = new Intl.DateTimeFormat("en-CA", {
  month: "long",
  year: "numeric",
});

/**
 * Month-grid date picker. Only dates in `bookable` (the booking window,
 * starting tomorrow) are selectable; month navigation is clamped to that range.
 */
function CalendarPicker({
  selected,
  bookable,
  onSelect,
}: {
  selected: string;
  bookable: string[];
  onSelect: (iso: string) => void;
}) {
  const bookableSet = useMemo(() => new Set(bookable), [bookable]);
  const [minY, minM] = bookable[0].split("-").map(Number);
  const [maxY, maxM] = bookable[bookable.length - 1].split("-").map(Number);
  const minIndex = minY * 12 + (minM - 1);
  const maxIndex = maxY * 12 + (maxM - 1);

  // View anchor (first of month), starting on the selected date's month or the
  // first bookable month. Only set once — navigating stays within the range.
  const [view, setView] = useState(() => {
    const base = selected && bookableSet.has(selected) ? selected : bookable[0];
    const [y, m] = base.split("-").map(Number);
    return { y, m: m - 1 };
  });

  const viewIndex = view.y * 12 + view.m;
  const prevDisabled = viewIndex <= minIndex;
  const nextDisabled = viewIndex >= maxIndex;

  function shift(delta: number) {
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  }

  const firstWeekday = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toISODate(new Date(view.y, view.m, d)));
  }

  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-navy-900/10">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          disabled={prevDisabled}
          aria-label="Previous month"
          className="grid h-9 w-9 place-items-center rounded-lg text-navy-900/70 transition-colors hover:bg-navy-900/5 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Chevron dir="left" />
        </button>
        <span className="font-display text-sm font-bold uppercase tracking-wide text-navy-900">
          {monthFmt.format(new Date(view.y, view.m, 1))}
        </span>
        <button
          type="button"
          onClick={() => shift(1)}
          disabled={nextDisabled}
          aria-label="Next month"
          className="grid h-9 w-9 place-items-center rounded-lg text-navy-900/70 transition-colors hover:bg-navy-900/5 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Chevron dir="right" />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span
            key={w}
            className="py-1 text-xs font-semibold uppercase text-navy-900/40"
          >
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`blank-${i}`} />;
          const day = Number(iso.split("-")[2]);
          const selectable = bookableSet.has(iso);
          const isSelected = iso === selected;
          return (
            <button
              key={iso}
              type="button"
              disabled={!selectable}
              aria-pressed={isSelected}
              onClick={() => onSelect(iso)}
              className={`grid aspect-square place-items-center rounded-lg text-sm font-medium transition-colors ${
                isSelected
                  ? "bg-teal-500 text-white shadow"
                  : selectable
                    ? "text-navy-900/80 hover:bg-teal-500/10 hover:text-teal-700"
                    : "cursor-not-allowed text-navy-900/20"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}
