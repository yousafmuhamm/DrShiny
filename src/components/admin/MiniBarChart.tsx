"use client";

import { useState } from "react";

type Point = { date: string; count: number };

/** Round a max value up to a clean axis ceiling (e.g. 3 -> 4, 7 -> 8, 11 -> 12). */
function niceCeil(value: number): number {
  if (value <= 4) return 4;
  if (value <= 8) return 8;
  return Math.ceil(value / 4) * 4;
}

function weekday(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  return d.toLocaleDateString("en-US", { weekday: "short" });
}

function monthDay(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * Interactive, dependency-free bar chart for daily bookings.
 * Hover a bar to see the exact date and count; clean numeric Y-axis
 * and date X-axis labels keep the numbers easy to read.
 */
export default function MiniBarChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);

  const peak = Math.max(0, ...data.map((d) => d.count));
  const ceil = niceCeil(peak);
  const ticks = [ceil, ceil / 2, 0];
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const average = data.length ? total / data.length : 0;

  return (
    <div>
      <div className="mb-4 flex items-baseline gap-4">
        <div>
          <p className="text-2xl font-bold tabular-nums text-navy-900">{total}</p>
          <p className="text-xs text-slate-500">bookings</p>
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums text-navy-900">
            {average.toFixed(1)}
          </p>
          <p className="text-xs text-slate-500">avg / day</p>
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums text-navy-900">{peak}</p>
          <p className="text-xs text-slate-500">busiest day</p>
        </div>
      </div>

      <div className="flex">
        {/* Y-axis labels */}
        <div className="flex h-40 w-6 flex-col justify-between pr-1 text-right text-[10px] tabular-nums text-slate-400">
          {ticks.map((t) => (
            <span key={t} className="leading-none">
              {t}
            </span>
          ))}
        </div>

        {/* Plot area */}
        <div className="relative flex-1">
          {/* Gridlines */}
          <div className="absolute inset-0 flex h-40 flex-col justify-between">
            {ticks.map((t) => (
              <div key={t} className="border-t border-dashed border-slate-100" />
            ))}
          </div>

          {/* Bars */}
          <div className="relative flex h-40 items-end gap-1.5">
            {data.map((d, i) => {
              const pct = ceil ? (d.count / ceil) * 100 : 0;
              const isActive = active === i;
              return (
                <div
                  key={d.date}
                  className="group relative flex h-full flex-1 items-end"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive((cur) => (cur === i ? null : cur))}
                >
                  {/* Tooltip */}
                  {isActive && (
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-navy-900 px-2.5 py-1.5 text-center shadow-lg">
                      <p className="text-[11px] font-medium text-white/70">
                        {weekday(d.date)}, {monthDay(d.date)}
                      </p>
                      <p className="text-sm font-bold text-white">
                        {d.count} {d.count === 1 ? "booking" : "bookings"}
                      </p>
                      <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-navy-900" />
                    </div>
                  )}
                  {/* Hover hit-area + bar */}
                  <div
                    className={`w-full rounded-t-md transition-colors ${
                      isActive
                        ? "bg-teal-600"
                        : "bg-teal-500/80 group-hover:bg-teal-500"
                    }`}
                    style={{ height: `${Math.max(pct, d.count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              );
            })}
          </div>

          {/* X-axis labels: show first, middle, last to stay readable */}
          <div className="mt-2 flex justify-between text-[10px] tabular-nums text-slate-400">
            <span>{data[0] ? monthDay(data[0].date) : ""}</span>
            {data.length > 2 && (
              <span>{monthDay(data[Math.floor(data.length / 2)].date)}</span>
            )}
            <span>
              {data.length ? monthDay(data[data.length - 1].date) : ""}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
