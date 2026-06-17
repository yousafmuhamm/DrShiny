"use client";

import { useState } from "react";
import Stars from "@/components/ui/Stars";
import { GoogleIcon, ArrowRightIcon } from "@/components/icons";
import { testimonials } from "@/lib/site";

const avatarColors = ["#1e5f8a", "#9b1c2e", "#137e8c", "#5b3a8a", "#b8731f"];

export default function Testimonials() {
  const [index, setIndex] = useState(0);
  const count = testimonials.length;

  const go = (dir: number) => setIndex((i) => (i + dir + count) % count);

  return (
    <section className="bg-cloud py-20 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="font-display inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-teal-600">
            <GoogleIcon className="h-5 w-5 text-teal-600" />
            Reviews
          </p>
          <h2 className="font-display mt-3 text-3xl font-extrabold uppercase leading-tight text-navy-900 sm:text-4xl">
            What our customers say
          </h2>
          <p className="mt-3 flex items-center justify-center gap-2 text-navy-900/60">
            <Stars rating={5} />
            <span className="text-sm font-medium">
              Rated 5.0 from 500+ happy customers
            </span>
          </p>
        </div>

        {/* Carousel viewport */}
        <div className="relative mt-12 overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {testimonials.map((t, i) => (
              <figure key={t.name} className="w-full shrink-0 px-1" aria-hidden={i !== index}>
                <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 text-center shadow-xl shadow-black/10 sm:p-10">
                  <Stars rating={t.rating} className="justify-center" />
                  <blockquote className="mt-5 text-lg leading-relaxed text-navy-900/80">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-6 flex items-center justify-center gap-3">
                    <span
                      className="grid h-11 w-11 place-items-center rounded-full text-sm font-semibold text-white"
                      style={{ backgroundColor: avatarColors[i % avatarColors.length] }}
                      aria-hidden
                    >
                      {t.initials}
                    </span>
                    <span className="text-left">
                      <span className="block font-display font-bold text-navy-900">
                        {t.name}
                      </span>
                      <span className="block text-sm text-navy-900/55">
                        {t.vehicle}
                      </span>
                    </span>
                  </figcaption>
                </div>
              </figure>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous review"
            className="grid h-11 w-11 place-items-center rounded-full border border-navy-900/15 text-navy-900 transition-colors hover:bg-navy-900 hover:text-white"
          >
            <ArrowRightIcon className="h-4 w-4 rotate-180" />
          </button>

          <div className="flex gap-2" role="tablist" aria-label="Choose review">
            {testimonials.map((t, i) => (
              <button
                key={t.name}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Review ${i + 1} of ${count}`}
                onClick={() => setIndex(i)}
                className={`h-2.5 rounded-full transition-all ${
                  i === index ? "w-6 bg-teal-500" : "w-2.5 bg-navy-900/20"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next review"
            className="grid h-11 w-11 place-items-center rounded-full border border-navy-900/15 text-navy-900 transition-colors hover:bg-navy-900 hover:text-white"
          >
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
