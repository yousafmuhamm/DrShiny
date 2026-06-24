"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { InvoiceStatus, PaymentMethod } from "@/lib/supabase";

const input =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";
const primaryBtn =
  "w-full rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400 disabled:opacity-50";
const darkBtn =
  "w-full rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-850 disabled:opacity-50";
const ghostBtn =
  "w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-teal-300";

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "etransfer", label: "E-transfer" },
  { id: "card", label: "Card" },
  { id: "other", label: "Other" },
];

export default function InvoiceActions({
  invoiceId,
  status,
  outstandingCents,
  hasEmail,
  squareEnabled,
  paymentLinkUrl,
}: {
  invoiceId: string;
  status: InvoiceStatus;
  outstandingCents: number;
  hasEmail: boolean;
  squareEnabled: boolean;
  paymentLinkUrl: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState<string | null>(paymentLinkUrl);
  const [amount, setAmount] = useState(
    outstandingCents > 0 ? (outstandingCents / 100).toFixed(2) : "",
  );
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");

  async function call(
    url: string,
    body: Record<string, unknown>,
    httpMethod = "POST",
  ) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: httpMethod,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        setBusy(false);
        return false;
      }
      router.refresh();
      setBusy(false);
      return true;
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
      return false;
    }
  }

  async function sendPaymentLink() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/invoices/payment-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: invoiceId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create the payment link.");
        return;
      }
      setLinkUrl(data.url ?? null);
      setNotice(
        data.emailed
          ? "Payment link emailed to the customer."
          : data.warning || "Payment link created.",
      );
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const isVoid = status === "void";
  const isPaid = status === "paid";

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {notice && <p className="text-sm text-teal-600">{notice}</p>}

      {!isVoid && (
        <button
          type="button"
          disabled={busy || !hasEmail}
          onClick={() => call("/api/admin/invoices/send", { id: invoiceId })}
          className={darkBtn}
          title={hasEmail ? "" : "No customer email on file"}
        >
          {status === "draft" ? "Send invoice email" : "Resend invoice email"}
        </button>
      )}

      {!isVoid && !isPaid && (
        <button
          type="button"
          disabled={busy || !hasEmail || !squareEnabled}
          onClick={sendPaymentLink}
          className={primaryBtn}
          title={
            !squareEnabled
              ? "Add SQUARE_ACCESS_TOKEN + SQUARE_LOCATION_ID to .env.local to enable"
              : !hasEmail
                ? "No customer email on file"
                : ""
          }
        >
          {linkUrl ? "Resend card payment link" : "Send card payment link"}
        </button>
      )}

      {linkUrl && (
        <div className="rounded-lg border border-slate-200 p-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Square payment link
          </p>
          <p className="break-all text-xs text-slate-600">{linkUrl}</p>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(linkUrl);
              setNotice("Link copied to clipboard.");
            }}
            className="mt-2 text-xs font-semibold text-teal-600 hover:text-teal-500"
          >
            Copy link
          </button>
        </div>
      )}

      {!isVoid && !isPaid && !payOpen && (
        <button
          type="button"
          onClick={() => setPayOpen(true)}
          className={primaryBtn}
        >
          Record payment
        </button>
      )}

      {payOpen && (
        <div className="space-y-2 rounded-lg border border-slate-200 p-3">
          <div>
            <label className={fieldLabel}>Amount $</label>
            <input
              type="number"
              min={0}
              step="0.01"
              className={input}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <label className={fieldLabel}>Method</label>
            <select
              className={input}
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            >
              {METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={fieldLabel}>Note (optional)</label>
            <input
              className={input}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const cents = Math.round((parseFloat(amount) || 0) * 100);
              if (cents <= 0) {
                setError("Enter a positive amount.");
                return;
              }
              const ok = await call("/api/admin/invoices/payments", {
                invoiceId,
                amountCents: cents,
                method,
                note,
              });
              if (ok) setPayOpen(false);
            }}
            className={primaryBtn}
          >
            {busy ? "Saving…" : "Save payment"}
          </button>
          <button
            type="button"
            onClick={() => setPayOpen(false)}
            className={ghostBtn}
          >
            Cancel
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => window.print()}
        className={ghostBtn}
      >
        Print / Save PDF
      </button>

      {!isVoid && !isPaid && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (confirm("Void this invoice? This can't be undone."))
              call(
                "/api/admin/invoices",
                { id: invoiceId, status: "void" },
                "PATCH",
              );
          }}
          className="w-full rounded-lg px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-50"
        >
          Void invoice
        </button>
      )}
    </div>
  );
}
