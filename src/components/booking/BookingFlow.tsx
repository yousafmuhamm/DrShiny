"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  formatMoney,
  formatWhen,
  priceCents,
  services,
  vehicleSizes,
  type BookingDraft,
  type ScheduledEvent,
  type VehicleSize,
} from "@/lib/booking";
import {
  CarIcon,
  CheckIcon,
  CheckCircleIcon,
  ShieldIcon,
  SparkleIcon,
} from "@/components/icons";
import PaymentStep from "@/components/booking/PaymentStep";
import CalendlyStep from "@/components/booking/CalendlyStep";

const tierIcon = { wash: CarIcon, deluxe: SparkleIcon, complete: ShieldIcon };

const steps = ["Date & time", "Service", "Pay"] as const;

const fieldClass =
  "w-full rounded-lg border border-navy-900/15 bg-white px-4 py-3 text-navy-900 placeholder:text-navy-900/40 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const labelClass = "mb-1.5 block text-sm font-medium text-navy-900/80";

type BookingFlowProps = {
  initialVehicle?: VehicleSize;
  initialTierId?: string;
  initialAddress?: string;
  initialPriority?: string;
};

export default function BookingFlow({
  initialVehicle = "sedan",
  initialTierId = "",
  initialAddress = "",
  initialPriority = "",
}: BookingFlowProps) {
  const [step, setStep] = useState(0);

  // Step 1 — Calendly scheduling result
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [scheduled, setScheduled] = useState(false);
  const [calendly, setCalendly] = useState({ eventUri: "", inviteeUri: "" });

  // Step 2
  const [vehicle, setVehicle] = useState<VehicleSize>(initialVehicle);
  const [tierId, setTierId] = useState(initialTierId);

  // Step 3
  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    address: initialAddress,
    notes: initialPriority ? `Main priority: ${initialPriority}` : "",
  });
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  const amountCents = tierId ? priceCents(tierId, vehicle) : 0;
  const initialVehicleLabel = vehicleSizes.find(
    (item) => item.id === initialVehicle,
  )?.label;
  const initialServiceName = services.find(
    (service) => service.id === initialTierId,
  )?.name;
  const hasStarterPreferences = Boolean(
    initialTierId || initialAddress || initialPriority,
  );

  const handleScheduled = useCallback((e: ScheduledEvent) => {
    setDate(e.date);
    setSlot(e.slot);
    setCalendly({ eventUri: e.eventUri, inviteeUri: e.inviteeUri });
    // Prefill the contact details Calendly already collected.
    setDetails((d) => ({
      ...d,
      name: d.name || e.name || "",
      email: d.email || e.email || "",
    }));
    setScheduled(true);
  }, []);

  const draft: BookingDraft = {
    date,
    slot,
    tierId,
    vehicle,
    ...details,
    calendlyEventUri: calendly.eventUri,
    calendlyInviteeUri: calendly.inviteeUri,
  };

  function submitDetails() {
    if (!details.name.trim() || !details.email.trim() || !details.phone.trim()) {
      setDetailsError("Please fill in your name, email and phone.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) {
      setDetailsError("Please enter a valid email address.");
      return;
    }
    setDetailsError(null);
    setShowPayment(true);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Stepper step={step} done={authorized} />

      <div className="mt-8 rounded-2xl bg-cloud p-5 shadow-2xl shadow-black/30 sm:p-8">
        {/* ── Step 1: schedule via Calendly ───────────────────── */}
        {step === 0 && (
          <section aria-labelledby="step-date">
            <StepHeading id="step-date" title="Pick a date & time" />
            {!scheduled ? (
              <>
                <p className="mt-2 text-sm text-navy-900/60">
                  Choose an available slot below. Your card isn&rsquo;t charged
                  until we confirm your time.
                </p>
                {hasStarterPreferences && (
                  <div className="mt-4 rounded-xl border border-teal-500/20 bg-teal-500/5 p-4">
                    <p className="font-display text-xs font-bold uppercase tracking-wide text-teal-700">
                      Your preferences are saved
                    </p>
                    <p className="mt-1.5 text-sm text-navy-900/70">
                      {[initialVehicleLabel, initialServiceName, initialAddress, initialPriority]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                )}
                <CalendlyStep
                  onScheduled={handleScheduled}
                  prefill={{ name: details.name, email: details.email }}
                />
              </>
            ) : (
              <>
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-teal-500/30 bg-teal-500/5 p-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-500 text-white">
                    <CheckIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-sm font-bold uppercase tracking-wide text-navy-900">
                      Time slot reserved
                    </p>
                    <p className="text-sm text-navy-900/70">
                      {formatWhen(date, slot)}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setScheduled(false);
                        setDate("");
                        setSlot("");
                        setCalendly({ eventUri: "", inviteeUri: "" });
                      }}
                      className="mt-1 text-xs font-medium text-teal-600 hover:text-teal-700"
                    >
                      Change time
                    </button>
                  </div>
                </div>
                <FlowNav
                  onNext={() => setStep(1)}
                  nextLabel="Choose service"
                />
              </>
            )}
          </section>
        )}

        {/* ── Step 2: service tier + vehicle ──────────────────── */}
        {step === 1 && (
          <section aria-labelledby="step-service">
            <StepHeading id="step-service" title="Choose your service" />

            <p className={`${labelClass} mt-5`}>Vehicle size</p>
            <div
              role="radiogroup"
              aria-label="Vehicle size"
              className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-navy-900/10"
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
                    className={`font-display rounded-full px-5 py-2 text-sm font-semibold uppercase tracking-wide transition-colors ${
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
                    onClick={() => setTierId(s.id)}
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

            <FlowNav
              onBack={() => setStep(0)}
              onNext={() => setStep(2)}
              nextDisabled={!tierId}
              nextLabel="Continue to details"
            />
          </section>
        )}

        {/* ── Step 3: details + pay ───────────────────────────── */}
        {step === 2 && (
          <section aria-labelledby="step-pay">
            {authorized ? (
              <SuccessPanel draft={draft} amountCents={amountCents} />
            ) : (
              <>
                <StepHeading
                  id="step-pay"
                  title={showPayment ? "Secure payment" : "Your details"}
                />
                <OrderSummary draft={draft} amountCents={amountCents} />

                {!showPayment ? (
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
                    <Field
                      label="Service address"
                      value={details.address}
                      onChange={(v) => setDetails({ ...details, address: v })}
                      placeholder="Where should we come? (Calgary area)"
                      autoComplete="street-address"
                    />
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
                    {detailsError && (
                      <p className="text-sm text-red-600">{detailsError}</p>
                    )}
                    <FlowNav
                      onBack={() => setStep(1)}
                      onNext={submitDetails}
                      nextLabel="Continue to payment"
                    />
                  </div>
                ) : (
                  <div className="mt-5">
                    <PaymentStep
                      draft={draft}
                      amountCents={amountCents}
                      onAuthorized={() => setAuthorized(true)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPayment(false)}
                      className="mt-4 text-sm font-medium text-navy-900/55 hover:text-navy-900"
                    >
                      ← Edit details
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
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

function OrderSummary({
  draft,
  amountCents,
}: {
  draft: BookingDraft;
  amountCents: number;
}) {
  const tierName = services.find((s) => s.id === draft.tierId)?.name ?? "—";
  const vehicleLabel =
    vehicleSizes.find((v) => v.id === draft.vehicle)?.label ?? "";
  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-white p-4 text-sm ring-1 ring-navy-900/10 sm:grid-cols-4">
      <SummaryItem label="Service" value={`${tierName}`} />
      <SummaryItem label="Vehicle" value={vehicleLabel} />
      <SummaryItem label="When" value={formatWhen(draft.date, draft.slot)} />
      <SummaryItem label="Total" value={formatMoney(amountCents)} accent />
    </dl>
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
  draft,
  amountCents,
}: {
  draft: BookingDraft;
  amountCents: number;
}) {
  return (
    <div className="py-4 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-teal-500/15 text-teal-600">
        <CheckCircleIcon className="h-9 w-9" />
      </span>
      <h2 className="font-display mt-5 text-2xl font-extrabold uppercase text-navy-900">
        Card authorized — pending approval
      </h2>
      <p className="mx-auto mt-3 max-w-md text-navy-900/65">
        Your card is on hold for{" "}
        <strong className="text-navy-900">{formatMoney(amountCents)}</strong> but
        hasn&rsquo;t been charged. We&rsquo;ve emailed the owner to confirm your{" "}
        <strong className="text-navy-900">
          {formatWhen(draft.date, draft.slot)}
        </strong>{" "}
        slot. Once they confirm, your card is charged and you&rsquo;ll get a
        confirmation email. If the time doesn&rsquo;t work, the hold is released —
        no charge.
      </p>
      <div className="mx-auto mt-6 max-w-sm">
        <OrderSummary draft={draft} amountCents={amountCents} />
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
