"use client";

import { useState } from "react";
import type {
  PricingAddon,
  PricingConfig,
  PricingService,
} from "@/lib/pricing-config";
import type { AddonPriceType, VehicleSize } from "@/lib/site";

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:bg-slate-50";
const moneyInput =
  "w-full rounded-lg border border-slate-200 py-2 pl-7 pr-3 text-sm tabular-nums focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:bg-slate-50 disabled:text-slate-400";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";
const actionBtn =
  "rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50";
const ghostBtn =
  "rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:border-teal-300";

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || `item-${Date.now()}`
  );
}

function dollars(cents?: number): string {
  return cents ? (cents / 100).toFixed(2) : "";
}

function cents(value: string): number | undefined {
  const parsed = Math.round((Number.parseFloat(value) || 0) * 100);
  return parsed > 0 ? parsed : undefined;
}

export default function PricingEditor({ initial }: { initial: PricingConfig }) {
  const [config, setConfig] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateService(index: number, patch: Partial<PricingService>) {
    setConfig((prev) => ({
      ...prev,
      services: prev.services.map((service, i) =>
        i === index ? { ...service, ...patch } : service,
      ),
    }));
  }

  function updateAddon(index: number, patch: Partial<PricingAddon>) {
    setConfig((prev) => ({
      ...prev,
      addons: prev.addons.map((addon, i) =>
        i === index ? { ...addon, ...patch } : addon,
      ),
    }));
  }

  function addService() {
    const index = config.services.length;
    setConfig((prev) => ({
      ...prev,
      services: [
        ...prev.services,
        {
          id: `service-${Date.now()}`,
          name: "New service",
          icon: "wash",
          prices: { sedan: 0, suv: 0, truck: 0, minivan: 0 },
          durationMinutes: 120,
          durations: { sedan: 120, suv: 120, truck: 120, minivan: 120 },
          features: [],
          active: true,
          sortOrder: index,
        },
      ],
    }));
  }

  function removeService(index: number) {
    setConfig((prev) => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== index),
    }));
  }

  function addAddon() {
    const index = config.addons.length;
    setConfig((prev) => ({
      ...prev,
      addons: [
        ...prev.addons,
        {
          id: `addon-${Date.now()}`,
          label: "New add-on",
          priceType: "fixed",
          priceCents: 0,
          addMinutes: 30,
          active: true,
          sortOrder: index,
        },
      ],
    }));
  }

  function removeAddon(index: number) {
    setConfig((prev) => ({
      ...prev,
      addons: prev.addons.filter((_, i) => i !== index),
    }));
  }

  async function save() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save pricing.");
        return;
      }
      setNotice("Pricing saved.");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/90 px-4 py-3 shadow-sm backdrop-blur">
        <div>
          <p className="text-sm font-semibold text-navy-900">Pricing &amp; time</p>
          <p className="text-xs text-slate-500">
            Set prices per vehicle size and how long each job blocks the calendar.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {notice && (
            <span className="text-sm font-medium text-teal-700">{notice}</span>
          )}
          {error && <span className="text-sm font-medium text-red-600">{error}</span>}
          <button type="button" disabled={busy} onClick={save} className={actionBtn}>
            {busy ? "Saving..." : "Save pricing"}
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-sm font-bold text-navy-900">Services</h2>
            <p className="text-xs text-slate-500">Edit pricing and job time.</p>
          </div>
          <button type="button" onClick={addService} className={ghostBtn}>
            + Add service
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {config.services.map((service, index) => (
            <div
              key={service.id}
              className={`space-y-4 p-5 transition-colors ${
                service.active === false ? "bg-slate-50/60" : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/10 text-sm font-bold text-teal-700">
                    {index + 1}
                  </span>
                  <input
                    className="rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-base font-bold text-navy-900 hover:border-slate-200 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    value={service.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      updateService(index, {
                        name,
                        id: service.id.startsWith("service-")
                          ? slug(name)
                          : service.id,
                      });
                    }}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-teal-500 focus:ring-teal-500/30"
                    checked={service.active !== false}
                    onChange={(e) =>
                      updateService(index, { active: e.target.checked })
                    }
                  />
                  {service.active !== false ? "Active" : "Hidden"}
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {config.vehicleSizes.map((vehicle) => (
                  <div key={vehicle.id} className="space-y-2">
                    <label className={label}>{vehicle.label}</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                        $
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        className={moneyInput}
                        value={service.prices[vehicle.id] ?? 0}
                        onChange={(e) =>
                          updateService(index, {
                            prices: {
                              ...service.prices,
                              [vehicle.id]: Number(e.target.value) || 0,
                            },
                          })
                        }
                      />
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        aria-label={`${vehicle.label} time in minutes`}
                        className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-12 text-sm tabular-nums focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        value={service.durations?.[vehicle.id] ?? service.durationMinutes}
                        onChange={(e) => {
                          const seeded = Object.fromEntries(
                            config.vehicleSizes.map((v) => [
                              v.id,
                              service.durations?.[v.id] ?? service.durationMinutes,
                            ]),
                          ) as Record<VehicleSize, number>;
                          updateService(index, {
                            durations: {
                              ...seeded,
                              [vehicle.id]: Math.max(0, Number(e.target.value) || 0),
                            },
                          });
                        }}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                        min
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => removeService(index)}
                  className="text-xs font-semibold text-slate-400 hover:text-red-600"
                >
                  Remove service
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-sm font-bold text-navy-900">Add-ons</h2>
            <p className="text-xs text-slate-500">Extra services customers can stack on.</p>
          </div>
          <button type="button" onClick={addAddon} className={ghostBtn}>
            + Add add-on
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {config.addons.map((addon, index) => (
            <div
              key={addon.id}
              className={`grid items-end gap-3 p-5 md:grid-cols-[1.4fr_.8fr_.7fr_.7fr_auto_auto] ${
                addon.active === false ? "bg-slate-50/60" : ""
              }`}
            >
              <div>
                <label className={label}>Name</label>
                <input
                  className={input}
                  value={addon.label}
                  onChange={(e) => {
                    const labelValue = e.target.value;
                    updateAddon(index, {
                      label: labelValue,
                      id: addon.id.startsWith("addon-") ? slug(labelValue) : addon.id,
                    });
                  }}
                />
              </div>
              <div>
                <label className={label}>Price type</label>
                <select
                  className={input}
                  value={addon.priceType}
                  onChange={(e) =>
                    updateAddon(index, {
                      priceType: e.target.value as AddonPriceType,
                    })
                  }
                >
                  <option value="fixed">Fixed</option>
                  <option value="from">From</option>
                  <option value="quote">Quote</option>
                </select>
              </div>
              <div>
                <label className={label}>Price</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                    $
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={moneyInput}
                    disabled={addon.priceType === "quote"}
                    placeholder={addon.priceType === "quote" ? "—" : "0.00"}
                    value={dollars(addon.priceCents)}
                    onChange={(e) =>
                      updateAddon(index, { priceCents: cents(e.target.value) })
                    }
                  />
                </div>
              </div>
              <div>
                <label className={label}>Time</label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-12 text-sm tabular-nums focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    value={addon.addMinutes}
                    onChange={(e) =>
                      updateAddon(index, {
                        addMinutes: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                    min
                  </span>
                </div>
              </div>
              <label className="flex h-[42px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-teal-500 focus:ring-teal-500/30"
                  checked={addon.active !== false}
                  onChange={(e) => updateAddon(index, { active: e.target.checked })}
                />
                {addon.active !== false ? "Active" : "Hidden"}
              </label>
              <div className="flex h-[42px] items-center">
                <button
                  type="button"
                  onClick={() => removeAddon(index)}
                  className="text-xs font-semibold text-slate-400 hover:text-red-600"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
