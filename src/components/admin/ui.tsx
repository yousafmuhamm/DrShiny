/**
 * Admin UI kit — small, reusable building blocks for the CRM. Light theme
 * (white cards, slate text) with navy/teal brand accents.
 */
import type { ReactNode } from "react";
import type { BookingStatus, InvoiceStatus } from "@/lib/supabase";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div>
        <h2 className="font-display text-sm font-bold text-navy-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent = false,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  accent?: boolean;
  icon?: ReactNode;
}) {
  return (
    <Card className={accent ? "ring-2 ring-teal-500/30" : ""}>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </span>
          {icon && <span className="text-teal-500">{icon}</span>}
        </div>
        <div className="mt-2 font-display text-2xl font-extrabold text-navy-900">
          {value}
        </div>
        {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
      </div>
    </Card>
  );
}

const BOOKING_BADGE: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-700 ring-amber-200",
  confirmed: "bg-teal-100 text-teal-700 ring-teal-200",
  declined: "bg-slate-100 text-slate-500 ring-slate-200",
  cancelled: "bg-red-100 text-red-600 ring-red-200",
};

const INVOICE_BADGE: Record<InvoiceStatus, string> = {
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  sent: "bg-blue-100 text-blue-700 ring-blue-200",
  paid: "bg-green-100 text-green-700 ring-green-200",
  void: "bg-slate-100 text-slate-400 ring-slate-200",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${BOOKING_BADGE[status]}`}
    >
      {status}
    </span>
  );
}

export function InvoiceBadge({ status }: { status: InvoiceStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${INVOICE_BADGE[status]}`}
    >
      {status}
    </span>
  );
}

export function EmptyState({
  title,
  hint,
}: {
  title: string;
  hint?: string;
}) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm font-medium text-slate-600">{title}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-xl font-extrabold text-navy-900">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
