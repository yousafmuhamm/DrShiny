"use client";

import { useCallback, useRef, useState } from "react";

type Props = {
  beforeSrc: string;
  afterSrc: string;
  /** Describe the vehicle/job for screen readers. */
  label: string;
};

export default function BeforeAfterSlider({ beforeSrc, afterSrc, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [pos, setPos] = useState(50);

  const setFromClientX = useCallback((clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const p = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(0, Math.min(100, p)));
  }, []);

  return (
    <figure className="group">
      <div
        ref={ref}
        className="relative aspect-[4/3] w-full touch-none select-none overflow-hidden rounded-2xl border border-white/10 shadow-lg shadow-black/30"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          dragging.current = false;
          e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        {/* After (base layer) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterSrc}
          alt={`${label} — after detailing`}
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Before (clipped to the left of the handle) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={beforeSrc}
          alt={`${label} — before detailing`}
          loading="lazy"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        />

        {/* Corner labels */}
        <span className="font-display absolute left-3 top-3 rounded-full bg-navy-900/80 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-white">
          Before
        </span>
        <span className="font-display absolute right-3 top-3 rounded-full bg-teal-500 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-white">
          After
        </span>

        {/* Divider + handle */}
        <div
          className="absolute inset-y-0 z-10 w-0.5 bg-white"
          style={{ left: `${pos}%` }}
          aria-hidden
        >
          <span className="absolute top-1/2 left-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-navy-900 shadow-lg">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
              <path
                d="M9 7l-4 5 4 5M15 7l4 5-4 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>

        {/* Accessible / keyboard control */}
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(pos)}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`Reveal slider for ${label}. Drag to compare before and after.`}
          className="absolute bottom-0 left-0 z-20 h-10 w-full cursor-ew-resize opacity-0"
        />
      </div>
    </figure>
  );
}
