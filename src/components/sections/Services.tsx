"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { CheckIcon, CarIcon, SparkleIcon, ShieldIcon } from "@/components/icons";
import type { PricingConfig } from "@/lib/pricing-config";
import type { VehicleSize } from "@/lib/site";

const serviceIcon = {
  wash: CarIcon,
  deluxe: SparkleIcon,
  complete: ShieldIcon,
};

export default function Services({ pricing }: { pricing: PricingConfig }) {
  const [size, setSize] = useState<VehicleSize>("sedan");
  const { services, vehicleSizes } = pricing;

  return (
    <section
      id="services"
      className="scroll-mt-24 bg-cloud pb-20 pt-4 sm:pb-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-600">
            Our Services
          </p>
          <h2 className="font-display mx-auto mt-3 max-w-2xl text-3xl font-extrabold uppercase leading-tight text-navy-900 sm:text-4xl">
            Premium services for your car
          </h2>
        </div>

        {/* Vehicle-size pricing toggle */}
        <div className="mt-8 flex flex-col items-center gap-2">
          <span
            id="vehicle-size-label"
            className="text-xs font-medium uppercase tracking-wide text-navy-900/50"
          >
            Pricing for your vehicle
          </span>
          <div
            role="radiogroup"
            aria-labelledby="vehicle-size-label"
            className="inline-flex rounded-full border border-navy-900/10 bg-white p-1 shadow-sm"
          >
            {vehicleSizes.map((v) => {
              const selected = v.id === size;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSize(v.id)}
                  className={`font-display rounded-full px-5 py-2 text-sm font-semibold uppercase tracking-wide transition-colors sm:px-7 ${
                    selected
                      ? "bg-teal-500 text-white shadow"
                      : "text-navy-900/60 hover:text-navy-900"
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Service cards (dark on the light section for contrast) */}
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {services.map((service) => {
            const Icon = serviceIcon[service.icon];
            return (
              <article
                key={service.id}
                className={`group relative flex flex-col rounded-2xl bg-navy-900 p-7 text-white shadow-xl shadow-black/10 ring-1 ring-white/5 transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-2xl hover:shadow-black/40 hover:ring-teal-500/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                  service.popular
                    ? "ring-teal-500/40 lg:-translate-y-3 lg:hover:-translate-y-5"
                    : ""
                }`}
              >
                {service.popular && (
                  <span className="font-display absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-teal-500 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-white">
                    Most Popular
                  </span>
                )}

                <span className="grid h-14 w-14 place-items-center rounded-full border border-teal-500/40 bg-teal-500/10 text-teal-400 transition-colors duration-300 group-hover:border-teal-500/60 group-hover:bg-teal-500/20">
                  <Icon className="h-7 w-7" />
                </span>

                <h3 className="font-display mt-5 text-xl font-bold uppercase tracking-wide">
                  {service.name}
                </h3>

                <p className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-sm text-white/50">from</span>
                  <span className="font-display text-3xl font-extrabold text-teal-400">
                    ${service.prices[size]}
                  </span>
                </p>

                <ul className="mt-5 flex-1 space-y-3 text-sm">
                  {service.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                      <span className="text-white/80">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  <Button href="/book" className="w-full">
                    Book Now
                  </Button>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-6 text-center text-sm text-navy-900/50">
          Prices shown for{" "}
          <span className="font-semibold text-navy-900/70">
            {vehicleSizes.find((v) => v.id === size)?.label}
          </span>
          . Final quote confirmed on booking.
        </p>
      </div>
    </section>
  );
}
