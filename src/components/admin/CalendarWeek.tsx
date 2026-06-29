"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  formatDate,
  minutesToTimeLabel,
  availableDates,
} from "@/lib/booking";
import type { CalendarEvent } from "@/lib/admin-data";
import type { PricingConfig } from "@/lib/pricing-config";
import Modal from "@/components/admin/Modal";
import NewBookingForm from "@/components/admin/NewBookingForm";
import { Card } from "@/components/admin/ui";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PX_PER_MIN = 0.9; // grid scale

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function CalendarWeek({
  pricing,
  weekStart,
  days,
  today,
  events,
  openMinutes,
  closeMinutes,
  prevWeek,
  nextWeek,
}: {
  pricing: PricingConfig;
  weekStart: string;
  days: string[];
  today: string;
  events: CalendarEvent[];
  openMinutes: number;
  closeMinutes: number;
  prevWeek: string;
  nextWeek: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [newDate, setNewDate] = useState<string>(today);
  const [blockOpen, setBlockOpen] = useState(false);

  const totalMinutes = closeMinutes - openMinutes;
  const gridHeight = totalMinutes * PX_PER_MIN;

  // Hour gridlines from open to close.
  const hourMarks: number[] = [];
  for (let m = Math.ceil(openMinutes / 60) * 60; m <= closeMinutes; m += 60) {
    hourMarks.push(m);
  }

  function eventsForDay(date: string) {
    return events
      .filter((e) => e.date === date)
      .sort((a, b) => a.startMinutes - b.startMinutes);
  }

  function openNewBooking(date: string) {
    setNewDate(date);
    setNewOpen(true);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/calendar?week=${prevWeek}`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-teal-300"
          >
            ← Prev
          </Link>
          <Link
            href="/admin/calendar"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-teal-300"
          >
            Today
          </Link>
          <Link
            href={`/admin/calendar?week=${nextWeek}`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-teal-300"
          >
            Next →
          </Link>
          <span className="ml-2 text-sm font-semibold text-navy-900">
            Week of {formatDate(weekStart)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBlockOpen(true)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 hover:border-teal-300"
          >
            Block time
          </button>
          <button
            type="button"
            onClick={() => openNewBooking(today)}
            className="rounded-lg bg-teal-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-teal-400"
          >
            + New booking
          </button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-[3rem_repeat(7,1fr)] border-b border-slate-100">
          <div />
          {days.map((d, i) => {
            const isToday = d === today;
            const dayNum = d.split("-")[2];
            return (
              <button
                type="button"
                key={d}
                onClick={() => openNewBooking(d)}
                className={`border-l border-slate-100 px-2 py-2 text-center transition hover:bg-slate-50 ${
                  isToday ? "bg-teal-50" : ""
                }`}
                title="Add a booking on this day"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {DAY_LABELS[i]}
                </div>
                <div
                  className={`text-sm font-bold ${
                    isToday ? "text-teal-600" : "text-navy-900"
                  }`}
                >
                  {dayNum}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[3rem_repeat(7,1fr)]">
          {/* Hour gutter */}
          <div className="relative" style={{ height: gridHeight }}>
            {hourMarks.map((m) => (
              <div
                key={m}
                className="absolute right-1 -translate-y-1/2 text-[10px] text-slate-400"
                style={{ top: (m - openMinutes) * PX_PER_MIN }}
              >
                {minutesToTimeLabel(m)}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {days.map((d) => (
            <div
              key={d}
              className="relative border-l border-slate-100"
              style={{ height: gridHeight }}
            >
              {hourMarks.map((m) => (
                <div
                  key={m}
                  className="absolute inset-x-0 border-t border-slate-50"
                  style={{ top: (m - openMinutes) * PX_PER_MIN }}
                />
              ))}
              {eventsForDay(d).map((e) => {
                const top = (e.startMinutes - openMinutes) * PX_PER_MIN;
                const height = Math.max(
                  18,
                  (e.endMinutes - e.startMinutes) * PX_PER_MIN,
                );
                return (
                  <button
                    type="button"
                    key={e.id}
                    onClick={() => setSelected(e)}
                    className={`absolute inset-x-0.5 overflow-hidden rounded-md px-1.5 py-0.5 text-left text-[10px] leading-tight ring-1 ${eventClass(e)}`}
                    style={{ top, height }}
                  >
                    <span className="block font-semibold">
                      {minutesToTimeLabel(e.startMinutes)}
                    </span>
                    <span className="block truncate">{e.title}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </Card>

      <p className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <Legend className="bg-teal-100 ring-teal-300" label="Confirmed" />
        <Legend className="bg-amber-100 ring-amber-300" label="Pending" />
        <Legend className="bg-slate-200 ring-slate-300" label="Blocked" />
        <span>Tip: click an empty day header to add a booking on that day.</span>
      </p>

      {/* Event detail drawer */}
      <EventDrawer
        event={selected}
        onClose={() => setSelected(null)}
        onChanged={() => {
          setSelected(null);
          router.refresh();
        }}
      />

      {/* New booking modal */}
      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New booking"
        wide
      >
        <NewBookingForm
          pricing={pricing}
          initialDate={availableDates().includes(newDate) ? newDate : ""}
          onCreated={() => {
            setNewOpen(false);
            router.refresh();
          }}
          onCancel={() => setNewOpen(false)}
        />
      </Modal>

      {/* Block time modal */}
      <Modal open={blockOpen} onClose={() => setBlockOpen(false)} title="Block time">
        <BlockTimeForm
          onCreated={() => {
            setBlockOpen(false);
            router.refresh();
          }}
          onCancel={() => setBlockOpen(false)}
        />
      </Modal>
    </div>
  );
}

function eventClass(e: CalendarEvent): string {
  if (e.kind === "block")
    return "bg-slate-200 text-slate-600 ring-slate-300";
  if (e.status === "pending")
    return "bg-amber-100 text-amber-800 ring-amber-300";
  return "bg-teal-100 text-teal-800 ring-teal-300";
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded ring-1 ${className}`} />
      {label}
    </span>
  );
}

function EventDrawer({
  event,
  onClose,
  onChanged,
}: {
  event: CalendarEvent | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [date, setDate] = useState("");
  const [startMinutes, setStartMinutes] = useState<number | null>(null);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"view" | "reschedule">("view");

  const dates = availableDates();

  if (!event) return null;

  async function reschedule() {
    if (!event) return;
    if (!date || startMinutes == null) {
      setError("Pick a new date and time.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: event.id, date, startMinutes, notify }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reschedule.");
        setBusy(false);
        return;
      }
      onChanged();
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  async function removeBlock() {
    if (!event) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/blocked-times", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: event.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not remove block.");
        setBusy(false);
        return;
      }
      onChanged();
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  const isBlock = event.kind === "block";

  return (
    <Modal open onClose={onClose} title={isBlock ? "Blocked time" : "Booking"}>
      <div className="space-y-3">
        <div>
          <p className="font-display text-base font-bold text-navy-900">
            {event.title}
          </p>
          <p className="mt-0.5 text-sm text-slate-500">
            {formatDate(event.date)} · {minutesToTimeLabel(event.startMinutes)} –{" "}
            {minutesToTimeLabel(event.endMinutes)}
          </p>
          {event.status && (
            <p className="mt-1 text-xs capitalize text-slate-400">
              Status: {event.status}
            </p>
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {isBlock ? (
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={removeBlock}
              disabled={busy}
              className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-400 disabled:opacity-50"
            >
              {busy ? "Removing…" : "Remove block"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-500 hover:text-navy-900"
            >
              Close
            </button>
          </div>
        ) : mode === "view" ? (
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href={`/admin/bookings/${event.id}`}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-navy-900 hover:border-teal-300"
            >
              View details
            </Link>
            <button
              type="button"
              onClick={() => {
                setMode("reschedule");
                setDate(event.date);
              }}
              className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-850"
            >
              Reschedule
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-500 hover:text-navy-900"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="space-y-3 border-t border-slate-100 pt-3">
            <div>
              <label className={fieldLabel}>New date</label>
              <select
                className={input}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              >
                <option value="">Select…</option>
                {dates.map((d) => (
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
                    Number.isFinite(h) && Number.isFinite(m)
                      ? h * 60 + m
                      : null,
                  );
                }}
              />
              <p className="mt-1 text-xs text-slate-400">
                Same duration is kept. Conflicts are rejected automatically.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={notify}
                onChange={(e) => setNotify(e.target.checked)}
                className="h-4 w-4 accent-teal-500"
              />
              Email the customer the new time + calendar invite
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={reschedule}
                disabled={busy}
                className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50"
              >
                {busy ? "Saving…" : "Confirm reschedule"}
              </button>
              <button
                type="button"
                onClick={() => setMode("view")}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-500 hover:text-navy-900"
              >
                Back
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function BlockTimeForm({
  onCreated,
  onCancel,
}: {
  onCreated: () => void;
  onCancel: () => void;
}) {
  const dates = availableDates();
  const [date, setDate] = useState(dates[0]);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("12:00");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toMinutes(v: string): number {
    const [h, m] = v.split(":").map(Number);
    return h * 60 + m;
  }

  async function submit() {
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
      onCreated();
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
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
          placeholder="Day off, lunch, maintenance…"
          onChange={(e) => setReason(e.target.value)}
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50"
        >
          {busy ? "Saving…" : "Block this time"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-500 hover:text-navy-900"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
