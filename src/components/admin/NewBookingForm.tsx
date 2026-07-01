"use client";

import { useEffect, useState } from "react";
import {
  addonPriceLabel,
  availableDates,
  formatDate,
  locationTypes,
  minutesToLabel,
  type LocationType,
  type VehicleSize,
} from "@/lib/booking";
import { serviceDurationMinutes } from "@/lib/site";
import type { PricingConfig } from "@/lib/pricing-config";

type Slot = { startMinutes: number; label: string; available: boolean };

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function NewBookingForm({
  pricing,
  initialDate = "",
  onCreated,
  onCancel,
}: {
  pricing: PricingConfig;
  initialDate?: string;
  onCreated: () => void;
  onCancel: () => void;
}) {
  const dates = availableDates();
  const [tierId, setTierId] = useState(pricing.services[0]?.id ?? "");
  const [vehicle, setVehicle] = useState<VehicleSize>("sedan");
  const [locationType, setLocationType] = useState<LocationType>("mobile");
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [date, setDate] = useState(
    initialDate && dates.includes(initialDate) ? initialDate : dates[0],
  );
  const [startMinutes, setStartMinutes] = useState<number | null>(null);
  const [notify, setNotify] = useState(true);

  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const requiresAddress =
    locationTypes.find((l) => l.id === locationType)?.requiresAddress ?? false;
  const selectedService = pricing.services.find((service) => service.id === tierId);
  const selectedAddons = pricing.addons.filter((addon) =>
    addonIds.includes(addon.id),
  );
  const duration =
    (selectedService ? serviceDurationMinutes(selectedService, vehicle) : 0) +
    selectedAddons.reduce((sum, addon) => sum + addon.addMinutes, 0);
  const addonsKey = addonIds.join(",");

  // The availability request we want to be showing results for. Vehicle is part
  // of the key because job duration (and slot fit) varies by vehicle size.
  const requestKey =
    date && tierId ? `${date}|${tierId}|${vehicle}|${addonsKey}` : "";

  // Results tagged with the request key they belong to. Loading is derived by
  // comparing the wanted key against the loaded one, keeping all state writes
  // inside async callbacks (no synchronous setState in the effect body).
  const [result, setResult] = useState<{ key: string; slots: Slot[] }>({
    key: "",
    slots: [],
  });

  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    const qs = new URLSearchParams({
      date,
      service: tierId,
      vehicle,
      addons: addonsKey,
    });
    fetch(`/api/booking/availability?${qs}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setResult({ key: requestKey, slots: data.slots ?? [] });
      })
      .catch(() => {
        if (!cancelled) setResult({ key: requestKey, slots: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, date, tierId, vehicle, addonsKey]);

  const loaded = result.key === requestKey;
  const loadingSlots = Boolean(requestKey) && !loaded;
  const slots = loaded ? result.slots : [];

  // The selected start only counts while it's an available slot in the current
  // results — derived (not stored) so changing service/date/add-ons can't leave
  // a stale selection behind. Avoids a setState-in-effect.
  const effectiveStart =
    startMinutes != null &&
    slots.some((s) => s.startMinutes === startMinutes && s.available)
      ? startMinutes
      : null;

  function toggleAddon(id: string) {
    setAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function submit() {
    if (effectiveStart == null) {
      setError("Pick a time slot.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierId,
          vehicle,
          locationType,
          addonIds,
          date,
          startMinutes: effectiveStart,
          notify,
          ...details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create booking.");
        setSubmitting(false);
        return;
      }
      onCreated();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label}>Service</label>
          <select
            className={input}
            value={tierId}
            onChange={(e) => setTierId(e.target.value)}
          >
            {pricing.services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Vehicle</label>
          <select
            className={input}
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value as VehicleSize)}
          >
            {pricing.vehicleSizes.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={label}>Location</label>
        <select
          className={input}
          value={locationType}
          onChange={(e) => setLocationType(e.target.value as LocationType)}
        >
          {locationTypes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={label}>Add-ons</label>
        <div className="flex flex-wrap gap-2">
          {pricing.addons.map((a) => {
            const checked = addonIds.includes(a.id);
            return (
              <button
                type="button"
                key={a.id}
                onClick={() => toggleAddon(a.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  checked
                    ? "border-teal-500 bg-teal-50 text-teal-700"
                    : "border-slate-200 text-slate-600 hover:border-teal-300"
                }`}
              >
                {a.label} · {addonPriceLabel(a)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label}>Date</label>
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
        <div>
          <label className={label}>
            Time {duration ? `(${minutesToLabel(duration)})` : ""}
          </label>
          {loadingSlots ? (
            <p className="py-2 text-sm text-slate-400">Loading…</p>
          ) : (
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
              {slots.filter((s) => s.available).length === 0 ? (
                <p className="py-2 text-sm text-slate-400">No open slots.</p>
              ) : (
                slots
                  .filter((s) => s.available)
                  .map((s) => (
                    <button
                      type="button"
                      key={s.startMinutes}
                      onClick={() => setStartMinutes(s.startMinutes)}
                      className={`rounded-md border px-2 py-1 text-xs font-medium ${
                        effectiveStart === s.startMinutes
                          ? "border-teal-500 bg-teal-500 text-white"
                          : "border-slate-200 text-slate-700 hover:border-teal-400"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label}>Name</label>
          <input
            className={input}
            value={details.name}
            onChange={(e) => setDetails({ ...details, name: e.target.value })}
          />
        </div>
        <div>
          <label className={label}>Phone</label>
          <input
            className={input}
            value={details.phone}
            onChange={(e) => setDetails({ ...details, phone: e.target.value })}
          />
        </div>
      </div>
      <div>
        <label className={label}>Email</label>
        <input
          className={input}
          type="email"
          value={details.email}
          onChange={(e) => setDetails({ ...details, email: e.target.value })}
        />
      </div>
      {requiresAddress && (
        <div>
          <label className={label}>Service address</label>
          <input
            className={input}
            value={details.address}
            onChange={(e) => setDetails({ ...details, address: e.target.value })}
          />
        </div>
      )}
      <div>
        <label className={label}>Notes</label>
        <textarea
          className={input}
          rows={2}
          value={details.notes}
          onChange={(e) => setDetails({ ...details, notes: e.target.value })}
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={notify}
          onChange={(e) => setNotify(e.target.checked)}
          className="h-4 w-4 accent-teal-500"
        />
        Email the customer a confirmation + calendar invite
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={submit}
          disabled={submitting}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50"
        >
          {submitting ? "Creating…" : "Create booking"}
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
