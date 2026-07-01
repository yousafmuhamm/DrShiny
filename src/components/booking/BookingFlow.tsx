"use client";

import { useState } from "react";
import Link from "next/link";
import {
  addonPriceLabel,
  formatDate,
  formatMoney,
  locationTypes,
  minutesToLabel,
  minutesToTimeLabel,
  type BookingDraft,
  type LocationType,
  type VehicleSize,
} from "@/lib/booking";
import type { PricingConfig } from "@/lib/pricing-config";
import { shopAddress, serviceDurationMinutes } from "@/lib/site";
import {
  CarIcon,
  CheckIcon,
  CheckCircleIcon,
  ShieldIcon,
  SparkleIcon,
} from "@/components/icons";
import DateTimeStep, {
  type DateTimeValue,
} from "@/components/booking/DateTimeStep";
import Turnstile from "@/components/booking/Turnstile";

const turnstileEnabled = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

const tierIcon = { wash: CarIcon, deluxe: SparkleIcon, complete: ShieldIcon };

const steps = ["Service", "Date & time", "Your details"] as const;

const fieldClass =
  "w-full rounded-lg border border-navy-900/15 bg-white px-4 py-3 text-navy-900 placeholder:text-navy-900/40 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const labelClass = "mb-1.5 block text-sm font-medium text-navy-900/80";

type BookingFlowProps = {
  pricing: PricingConfig;
  initialVehicle?: VehicleSize;
  initialTierId?: string;
  initialLocationType?: LocationType;
  initialAddress?: string;
  initialPriority?: string;
};

export default function BookingFlow({
  pricing,
  initialVehicle = "sedan",
  initialTierId = "",
  initialLocationType = "mobile",
  initialAddress = "",
  initialPriority = "",
}: BookingFlowProps) {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);

  // Step 0 — service selection
  const [vehicle, setVehicle] = useState<VehicleSize>(initialVehicle);
  const [tierId, setTierId] = useState(initialTierId);
  const [locationType, setLocationType] =
    useState<LocationType>(initialLocationType);
  const [addonIds, setAddonIds] = useState<string[]>([]);

  // Step 1 — date & time
  const [when, setWhen] = useState<DateTimeValue>({
    date: "",
    startMinutes: null,
  });

  // Step 2 — contact details
  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    address: initialAddress,
    notes: initialPriority ? `Main priority: ${initialPriority}` : "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const { services, addons, vehicleSizes } = pricing;

  const location = locationTypes.find((l) => l.id === locationType)!;
  const tier = services.find((s) => s.id === tierId);
  const selectedAddons = addonIds
    .map((id) => addons.find((a) => a.id === id))
    .filter((addon): addon is (typeof addons)[number] => Boolean(addon));
  const durationMinutes =
    (tier ? serviceDurationMinutes(tier, vehicle) : 0) +
    selectedAddons.reduce((sum, addon) => sum + addon.addMinutes, 0);
  const totalCents = tier
    ? tier.prices[vehicle] * 100 +
      selectedAddons.reduce((sum, addon) => sum + (addon.priceCents ?? 0), 0)
    : 0;
  const totalIsEstimate = selectedAddons.some(
    (addon) => addon.priceType === "from" || addon.priceType === "quote",
  );

  // Changing service or add-ons can shift availability — clear the chosen slot.
  function changeTier(id: string) {
    setTierId(id);
    setWhen((w) => ({ ...w, startMinutes: null }));
  }
  function toggleAddon(id: string) {
    setAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
    setWhen((w) => ({ ...w, startMinutes: null }));
  }

  const draft: BookingDraft = {
    tierId,
    vehicle,
    addonIds,
    locationType,
    date: when.date,
    startMinutes: when.startMinutes ?? 0,
    durationMinutes,
    ...details,
  };

  async function submit() {
    if (!details.name.trim() || !details.phone.trim()) {
      setError("Please fill in your name and phone.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (location.requiresAddress && !details.address.trim()) {
      setError("Please enter the address where we should come.");
      return;
    }
    if (turnstileEnabled && !captchaToken) {
      setError("Please complete the verification check below.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, turnstileToken: captchaToken }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setError(
          data.error || "That time was just requested — pick another slot.",
        );
        setWhen((w) => ({ ...w, startMinutes: null }));
        setStep(1);
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not send your request.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Stepper step={step} done={done} />

      <div className="mt-8 rounded-2xl bg-cloud p-5 shadow-2xl shadow-black/30 sm:p-8">
        {done ? (
          <SuccessPanel
            pricing={pricing}
            draft={draft}
            totalCents={totalCents}
            totalIsEstimate={totalIsEstimate}
          />
        ) : (
          <>
            {/* ── Step 0: service + vehicle + location + add-ons ── */}
            {step === 0 && (
              <section aria-labelledby="step-service">
                <StepHeading id="step-service" title="Choose your service" />

                <p className={`${labelClass} mt-5`}>Vehicle size</p>
                <div
                  role="radiogroup"
                  aria-label="Vehicle size"
                  className="inline-flex flex-wrap gap-1 rounded-2xl bg-white p-1 shadow-sm ring-1 ring-navy-900/10"
                >
                  {vehicleSizes.map((v) => {
                    const selected = v.id === vehicle;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setVehicle(v.id)}
                        className={`font-display rounded-xl px-4 py-2 text-sm font-semibold uppercase tracking-wide transition-colors ${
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

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {services.map((s) => {
                    const Icon = tierIcon[s.icon];
                    const selected = s.id === tierId;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => changeTier(s.id)}
                        aria-pressed={selected}
                        className={`relative flex flex-col rounded-2xl border-2 bg-white p-5 text-left transition-all ${
                          selected
                            ? "border-teal-500 shadow-lg shadow-teal-500/15"
                            : "border-navy-900/10 hover:border-teal-500/50"
                        }`}
                      >
                        {s.popular && (
                          <span className="font-display absolute -top-2.5 right-4 rounded-full bg-teal-500 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wider text-white">
                            Popular
                          </span>
                        )}
                        <span
                          className={`grid h-11 w-11 place-items-center rounded-full ${
                            selected
                              ? "bg-teal-500 text-white"
                              : "bg-teal-500/10 text-teal-600"
                          }`}
                        >
                          <Icon className="h-6 w-6" />
                        </span>
                        <span className="font-display mt-3 text-base font-bold uppercase tracking-wide text-navy-900">
                          {s.name}
                        </span>
                        <span className="font-display mt-1 text-2xl font-extrabold text-teal-600">
                          {formatMoney(s.prices[vehicle] * 100)}
                        </span>
                        <span className="mt-0.5 text-xs font-medium text-navy-900/50">
                          About {minutesToLabel(serviceDurationMinutes(s, vehicle))}
                        </span>
                        <ul className="mt-3 space-y-1.5">
                          {s.features.slice(0, 3).map((f) => (
                            <li
                              key={f}
                              className="flex items-start gap-1.5 text-xs text-navy-900/65"
                            >
                              <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-500" />
                              {f}
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>

                {/* Location type */}
                <p className={`${labelClass} mt-7`}>Where would you like it?</p>
                <div
                  role="radiogroup"
                  aria-label="Location"
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {locationTypes.map((l) => {
                    const selected = l.id === locationType;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setLocationType(l.id)}
                        className={`rounded-2xl border-2 bg-white p-4 text-left transition-all ${
                          selected
                            ? "border-teal-500 shadow-lg shadow-teal-500/15"
                            : "border-navy-900/10 hover:border-teal-500/50"
                        }`}
                      >
                        <span className="font-display block text-sm font-bold uppercase tracking-wide text-navy-900">
                          {l.label}
                        </span>
                        <span className="mt-1 block text-xs text-navy-900/60">
                          {l.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Add-ons */}
                {addons.length > 0 && (
                  <>
                    <p className={`${labelClass} mt-7`}>
                      Add-ons{" "}
                      <span className="font-normal text-navy-900/45">
                        (optional)
                      </span>
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {addons.map((a) => {
                        const checked = addonIds.includes(a.id);
                        return (
                          <label
                            key={a.id}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 transition-colors ${
                              checked
                                ? "border-teal-500 ring-1 ring-teal-500/30"
                                : "border-navy-900/10 hover:border-teal-500/40"
                            }`}
                          >
                            <span className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAddon(a.id)}
                                className="h-4 w-4 accent-teal-500"
                              />
                              <span>
                                <span className="block text-sm font-medium text-navy-900">
                                  {a.label}
                                </span>
                                <span className="block text-xs text-navy-900/50">
                                  +{minutesToLabel(a.addMinutes)}
                                </span>
                              </span>
                            </span>
                            <span className="font-display whitespace-nowrap text-sm font-bold text-teal-600">
                              {addonPriceLabel(a)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}

                <FlowNav
                  onNext={() => setStep(1)}
                  nextDisabled={!tierId}
                  nextLabel="Choose date & time"
                />
              </section>
            )}

            {/* ── Step 1: date & time ───────────────────────────── */}
            {step === 1 && (
              <section aria-labelledby="step-date">
                <StepHeading id="step-date" title="Pick a date & time" />
                <p className="mt-2 text-sm text-navy-900/60">
                  This service takes about{" "}
                  <strong className="text-navy-900">
                    {minutesToLabel(durationMinutes)}
                  </strong>
                  . Times that are already booked are greyed out.
                </p>
                <DateTimeStep
                  tierId={tierId}
                  vehicle={vehicle}
                  addonIds={addonIds}
                  value={when}
                  onChange={setWhen}
                />
                <FlowNav
                  onBack={() => setStep(0)}
                  onNext={() => setStep(2)}
                  nextDisabled={!when.date || when.startMinutes == null}
                  nextLabel="Continue to details"
                />
              </section>
            )}

            {/* ── Step 2: contact details ───────────────────────── */}
            {step === 2 && (
              <section aria-labelledby="step-details">
                <StepHeading id="step-details" title="Your details" />
                <OrderSummary
                  pricing={pricing}
                  draft={draft}
                  totalCents={totalCents}
                  totalIsEstimate={totalIsEstimate}
                />

                <div className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Full name"
                      value={details.name}
                      onChange={(v) => setDetails({ ...details, name: v })}
                      placeholder="Jane Doe"
                      autoComplete="name"
                    />
                    <Field
                      label="Phone"
                      value={details.phone}
                      onChange={(v) => setDetails({ ...details, phone: v })}
                      placeholder="403-555-0199"
                      type="tel"
                      autoComplete="tel"
                    />
                  </div>
                  <Field
                    label="Email"
                    value={details.email}
                    onChange={(v) => setDetails({ ...details, email: v })}
                    placeholder="you@email.com"
                    type="email"
                    autoComplete="email"
                  />

                  {location.requiresAddress ? (
                    <Field
                      label="Service address"
                      value={details.address}
                      onChange={(v) => setDetails({ ...details, address: v })}
                      placeholder="Where should we come? (Calgary area)"
                      autoComplete="street-address"
                    />
                  ) : (
                    <div className="rounded-xl border border-teal-500/20 bg-teal-500/5 p-4">
                      <p className="font-display text-xs font-bold uppercase tracking-wide text-teal-700">
                        Drop-off location
                      </p>
                      <p className="mt-1 text-sm text-navy-900/70">
                        {shopAddress}
                      </p>
                    </div>
                  )}

                  <div>
                    <label className={labelClass}>Notes (optional)</label>
                    <textarea
                      value={details.notes}
                      onChange={(e) =>
                        setDetails({ ...details, notes: e.target.value })
                      }
                      rows={2}
                      placeholder="Anything we should know?"
                      className={fieldClass}
                    />
                  </div>

                  <Turnstile onToken={setCaptchaToken} />

                  {error && <p className="text-sm text-red-600">{error}</p>}

                  <FlowNav
                    onBack={() => setStep(1)}
                    onNext={submit}
                    nextDisabled={submitting}
                    nextLabel={submitting ? "Sending…" : "Request booking"}
                  />
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────
function Stepper({ step, done }: { step: number; done: boolean }) {
  return (
    <ol className="flex items-center justify-center gap-2 sm:gap-4">
      {steps.map((label, i) => {
        const active = i === step && !done;
        const complete = done || i < step;
        return (
          <li key={label} className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2">
              <span
                className={`font-display grid h-8 w-8 place-items-center rounded-full text-sm font-bold transition-colors ${
                  complete
                    ? "bg-teal-500 text-white"
                    : active
                      ? "bg-white text-teal-600 ring-2 ring-teal-500"
                      : "bg-white/10 text-white/50"
                }`}
              >
                {complete ? <CheckIcon className="h-4 w-4" /> : i + 1}
              </span>
              <span
                className={`font-display hidden text-xs font-semibold uppercase tracking-wide sm:block ${
                  active || complete ? "text-white" : "text-white/45"
                }`}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span
                className={`h-px w-6 sm:w-10 ${complete ? "bg-teal-500" : "bg-white/15"}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function StepHeading({ id, title }: { id: string; title: string }) {
  return (
    <h2
      id={id}
      className="font-display text-xl font-extrabold uppercase tracking-tight text-navy-900 sm:text-2xl"
    >
      {title}
    </h2>
  );
}

function FlowNav({
  onBack,
  onNext,
  nextDisabled,
  nextLabel,
}: {
  onBack?: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLabel: string;
}) {
  return (
    <div className="mt-7 flex items-center justify-between gap-3">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="font-display text-sm font-semibold uppercase tracking-wide text-navy-900/55 hover:text-navy-900"
        >
          ← Back
        </button>
      ) : (
        <span />
      )}
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        className="font-display inline-flex items-center justify-center rounded-full bg-teal-500 px-7 py-3 text-sm font-semibold uppercase tracking-wide text-white shadow-lg shadow-teal-500/25 transition-all hover:-translate-y-0.5 hover:bg-teal-400 disabled:pointer-events-none disabled:opacity-50"
      >
        {nextLabel}
      </button>
    </div>
  );
}

function whenLabel(draft: BookingDraft): string {
  if (!draft.date || draft.startMinutes == null) return "—";
  return `${formatDate(draft.date)}, ${minutesToTimeLabel(draft.startMinutes)}`;
}

function OrderSummary({
  pricing,
  draft,
  totalCents,
  totalIsEstimate,
}: {
  pricing: PricingConfig;
  draft: BookingDraft;
  totalCents: number;
  totalIsEstimate: boolean;
}) {
  const tierName =
    pricing.services.find((s) => s.id === draft.tierId)?.name ?? "—";
  const vehicleLabel =
    pricing.vehicleSizes.find((v) => v.id === draft.vehicle)?.label ?? "";
  const locationLabel =
    locationTypes.find((l) => l.id === draft.locationType)?.label ?? "";
  const addonLabels = draft.addonIds.map(
    (id) => pricing.addons.find((a) => a.id === id)?.label ?? id,
  );
  const total = totalIsEstimate
    ? `From ${formatMoney(totalCents)}`
    : formatMoney(totalCents);
  return (
    <div className="mt-4 rounded-xl bg-white p-4 ring-1 ring-navy-900/10">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
        <SummaryItem label="Service" value={tierName} />
        <SummaryItem label="Vehicle" value={vehicleLabel} />
        <SummaryItem label="Location" value={locationLabel} />
        <SummaryItem label="When" value={whenLabel(draft)} />
        <SummaryItem
          label="Duration"
          value={minutesToLabel(draft.durationMinutes)}
        />
        <SummaryItem label="Total" value={total} accent />
      </dl>
      {addonLabels.length > 0 && (
        <p className="mt-3 border-t border-navy-900/5 pt-3 text-xs text-navy-900/60">
          <span className="font-semibold text-navy-900/75">Add-ons: </span>
          {addonLabels.join(", ")}
        </p>
      )}
      {totalIsEstimate && (
        <p className="mt-2 text-xs text-navy-900/50">
          Final price confirmed in person.
        </p>
      )}
    </div>
  );
}

function SummaryItem({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <dt className="text-[0.7rem] uppercase tracking-wide text-navy-900/45">
        {label}
      </dt>
      <dd
        className={`font-medium ${accent ? "font-display text-base font-extrabold text-teal-600" : "text-navy-900"}`}
      >
        {value}
      </dd>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={fieldClass}
      />
    </div>
  );
}

function SuccessPanel({
  pricing,
  draft,
  totalCents,
  totalIsEstimate,
}: {
  pricing: PricingConfig;
  draft: BookingDraft;
  totalCents: number;
  totalIsEstimate: boolean;
}) {
  return (
    <div className="py-4 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-teal-500/15 text-teal-600">
        <CheckCircleIcon className="h-9 w-9" />
      </span>
      <h2 className="font-display mt-5 text-2xl font-extrabold uppercase text-navy-900">
        Request sent
      </h2>
      <p className="mx-auto mt-3 max-w-md text-navy-900/65">
        Thanks! We&rsquo;ve received your request for{" "}
        <strong className="text-navy-900">{whenLabel(draft)}</strong> and emailed
        you a copy. We&rsquo;ll confirm your appointment shortly — your time is
        held in the meantime. Payment is collected in person once the job is
        complete.
      </p>
      <div className="mx-auto mt-6 max-w-md text-left">
        <OrderSummary
          pricing={pricing}
          draft={draft}
          totalCents={totalCents}
          totalIsEstimate={totalIsEstimate}
        />
      </div>
      <Link
        href="/"
        className="font-display mt-7 inline-flex items-center justify-center rounded-full border border-navy-900/15 px-7 py-3 text-sm font-semibold uppercase tracking-wide text-navy-900 transition-colors hover:bg-navy-900 hover:text-white"
      >
        Back to home
      </Link>
    </div>
  );
}
