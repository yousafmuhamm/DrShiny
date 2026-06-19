"use client";

import { useState, type CSSProperties } from "react";

export function ShineSlider() {
  const [position, setPosition] = useState(54);
  const sliderStyle = {
    "--shine-position": `${position}%`,
  } as CSSProperties;

  return (
    <div className="shine-demo" style={sliderStyle}>
      <div className="shine-demo__before" aria-hidden="true">
        <span>Before</span>
      </div>
      <div className="shine-demo__after" aria-hidden="true">
        <span>After</span>
      </div>
      <div className="shine-demo__handle" aria-hidden="true" />
      <label className="sr-only" htmlFor="shine-comparison">
        Compare Dr. Shiny before and after detailing result
      </label>
      <input
        id="shine-comparison"
        aria-label="Compare before and after detailing result"
        className="shine-demo__range"
        max="82"
        min="18"
        type="range"
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
      />
    </div>
  );
}
