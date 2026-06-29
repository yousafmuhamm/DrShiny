"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  GridIcon,
  InboxIcon,
  CalendarIcon,
  ListIcon,
  UsersIcon,
  ReceiptIcon,
  PricingIcon,
  SettingsIcon,
  LogoutIcon,
  MenuIcon,
  CloseIcon,
} from "@/components/icons";

type NavItem = {
  href: string;
  label: string;
  icon: typeof GridIcon;
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: GridIcon },
  { href: "/admin/requests", label: "Requests", icon: InboxIcon },
  { href: "/admin/calendar", label: "Calendar", icon: CalendarIcon },
  { href: "/admin/bookings", label: "Bookings", icon: ListIcon },
  { href: "/admin/customers", label: "Customers", icon: UsersIcon },
  { href: "/admin/billing", label: "Billing", icon: ReceiptIcon },
  { href: "/admin/pricing", label: "Pricing", icon: PricingIcon },
  { href: "/admin/settings", label: "Settings", icon: SettingsIcon },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Sidebar({
  adminEmail,
  pendingCount,
}: {
  adminEmail: string;
  pendingCount: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-teal-500/10 text-teal-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
            }`}
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="flex-1">{label}</span>
            {href === "/admin/requests" && pendingCount > 0 && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">
                {pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const account = (
    <div className="border-t border-slate-100 p-3">
      <div className="flex items-center gap-3 rounded-xl px-3 py-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
          {adminEmail.slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-navy-900">
            {adminEmail}
          </p>
          <p className="text-[11px] text-slate-400">Signed in</p>
        </div>
        <Link
          href="/admin/logout"
          prefetch={false}
          title="Sign out"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
        >
          <LogoutIcon className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );

  const brand = (
    <Link
      href="/admin"
      onClick={() => setOpen(false)}
      className="m-3 flex items-center gap-3 rounded-xl bg-navy-900 px-4 py-3"
    >
      <Image
        src="/brand/dr-shiny-logo-white.png"
        alt="Dr. Shiny"
        width={1061}
        height={821}
        priority
        className="h-9 w-auto object-contain"
      />
      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white/80">
        Admin
      </span>
    </Link>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        {brand}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <MenuIcon className="h-5 w-5" />
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        {brand}
        {nav}
        {account}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-0 flex h-full w-64 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between pr-3">
              {brand}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            {nav}
            {account}
          </div>
        </div>
      )}
    </>
  );
}
