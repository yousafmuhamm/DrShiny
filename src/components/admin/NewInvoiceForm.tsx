"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { money } from "@/lib/admin-format";

export type InvoiceSeed = {
  bookingId?: string;
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  lineItems: { description: string; quantity: number; unitCents: number }[];
};

type Line = { description: string; quantity: number; dollars: string };

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

function centsToDollars(cents: number): string {
  return cents ? (cents / 100).toFixed(2) : "";
}

export default function NewInvoiceForm({ seed }: { seed: InvoiceSeed }) {
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>(
    seed.lineItems.map((li) => ({
      description: li.description,
      quantity: li.quantity,
      dollars: centsToDollars(li.unitCents),
    })),
  );
  const [taxPercent, setTaxPercent] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [notes, setNotes] = useState("");
  const [customerName, setCustomerName] = useState(seed.customerName ?? "");
  const [customerEmail, setCustomerEmail] = useState(seed.customerEmail ?? "");
  const [customerPhone, setCustomerPhone] = useState(seed.customerPhone ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateLine(i: number, patch: Partial<Line>) {
    setLines((prev) =>
      prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)),
    );
  }
  function addLine() {
    setLines((prev) => [...prev, { description: "", quantity: 1, dollars: "" }]);
  }
  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  const subtotalCents = lines.reduce(
    (sum, l) =>
      sum + Math.round((parseFloat(l.dollars) || 0) * 100) * (l.quantity || 1),
    0,
  );
  const taxRate = Math.max(0, parseFloat(taxPercent) || 0);
  const taxCents = Math.round((subtotalCents * taxRate) / 100);
  const totalCents = subtotalCents + taxCents;

  async function submit() {
    const lineItems = lines
      .map((l) => ({
        description: l.description.trim(),
        quantity: Math.max(1, Math.round(l.quantity) || 1),
        unitCents: Math.round((parseFloat(l.dollars) || 0) * 100),
      }))
      .filter((l) => l.description && l.unitCents >= 0);

    if (lineItems.length === 0) {
      setError("Add at least one line item with a description and price.");
      return;
    }
    if (!seed.customerId && !customerEmail.trim()) {
      setError("Add a customer email so this invoice can be sent.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: seed.bookingId,
          customerId: seed.customerId,
          customer: seed.customerId
            ? undefined
            : {
                name: customerName.trim(),
                email: customerEmail.trim(),
                phone: customerPhone.trim(),
              },
          lineItems,
          taxCents,
          dueAt: dueAt || undefined,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create invoice.");
        setBusy(false);
        return;
      }
      router.push(`/admin/billing/${data.id}`);
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 p-4">
        <div className="mb-3">
          <h3 className="font-display text-sm font-bold text-navy-900">
            Customer
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Create a walk-in customer here, or use the customer already attached
            to this invoice.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={fieldLabel}>Name</label>
            <input
              className={input}
              value={customerName}
              disabled={Boolean(seed.customerId)}
              placeholder="Customer name"
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </div>
          <div>
            <label className={fieldLabel}>Email</label>
            <input
              type="email"
              className={input}
              value={customerEmail}
              disabled={Boolean(seed.customerId)}
              placeholder="customer@example.com"
              onChange={(e) => setCustomerEmail(e.target.value)}
            />
          </div>
          <div>
            <label className={fieldLabel}>Phone (optional)</label>
            <input
              className={input}
              value={customerPhone}
              disabled={Boolean(seed.customerId)}
              placeholder="403-555-0123"
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_4rem_6rem_2rem] gap-2">
            <div>
              {i === 0 && <label className={fieldLabel}>Description</label>}
              <input
                className={input}
                value={l.description}
                placeholder="Service or item"
                onChange={(e) => updateLine(i, { description: e.target.value })}
              />
            </div>
            <div>
              {i === 0 && <label className={fieldLabel}>Qty</label>}
              <input
                type="number"
                min={1}
                className={input}
                value={l.quantity}
                onChange={(e) =>
                  updateLine(i, { quantity: Number(e.target.value) || 1 })
                }
              />
            </div>
            <div>
              {i === 0 && <label className={fieldLabel}>Unit $</label>}
              <input
                type="number"
                min={0}
                step="0.01"
                className={input}
                value={l.dollars}
                placeholder="0.00"
                onChange={(e) => updateLine(i, { dollars: e.target.value })}
              />
            </div>
            <div className="flex items-end">
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeLine(i)}
                  className="mb-1 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-500"
                  aria-label="Remove line"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={addLine}
          className="text-sm font-semibold text-teal-600 hover:text-teal-700"
        >
          + Add line item
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={fieldLabel}>Tax % (optional)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            className={input}
            value={taxPercent}
            placeholder="5"
            onChange={(e) => setTaxPercent(e.target.value)}
          />
        </div>
        <div>
          <label className={fieldLabel}>Due date (optional)</label>
          <input
            type="date"
            className={input}
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label className={fieldLabel}>Notes (optional)</label>
        <textarea
          rows={2}
          className={input}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="space-y-1 rounded-xl bg-slate-50 p-4 text-sm">
        <Row label="Subtotal" value={money(subtotalCents)} />
        {taxCents > 0 && (
          <Row label={`Tax (${taxRate}%)`} value={money(taxCents)} />
        )}
        <div className="flex items-center justify-between border-t border-slate-200 pt-1 font-display text-base font-extrabold text-navy-900">
          <span>Total</span>
          <span>{money(totalCents)}</span>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50"
        >
          {busy ? "Creating…" : "Create draft invoice"}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-slate-600">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
