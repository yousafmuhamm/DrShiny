"use client";

import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { PhoneIcon, MenuIcon, CloseIcon } from "@/components/icons";
import { navItems, sectionIds, site } from "@/lib/site";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("home");

  // Solid header style once scrolled past the hero top band.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Active-section highlighting via IntersectionObserver.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Lock body scroll while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => href === `#${active}`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open
          ? "bg-navy-900/95 shadow-lg shadow-black/30 backdrop-blur"
          : "bg-transparent"
      }`}
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        <a href="#home" aria-label={`${site.name} — home`} className="shrink-0">
          <Logo />
        </a>

        {/* Desktop nav */}
        <ul className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                aria-current={isActive(item.href) ? "true" : undefined}
                className={`font-display text-sm font-semibold uppercase tracking-wide transition-colors ${
                  isActive(item.href)
                    ? "text-teal-400"
                    : "text-white/80 hover:text-teal-300"
                }`}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <a
            href="/book"
            className="font-display hidden items-center rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:border-teal-400 hover:text-teal-300 lg:inline-flex"
          >
            Book
          </a>
          <a
            href={site.phoneHref}
            className="hidden items-center gap-2 rounded-full bg-teal-500 px-5 py-2.5 font-display text-sm font-semibold text-white shadow-lg shadow-teal-500/20 transition-colors hover:bg-teal-400 sm:inline-flex"
          >
            <PhoneIcon className="h-4 w-4" />
            {site.phoneDisplay}
          </a>

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid h-11 w-11 place-items-center rounded-full text-white lg:hidden"
          >
            {open ? (
              <CloseIcon className="h-6 w-6" />
            ) : (
              <MenuIcon className="h-6 w-6" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu panel */}
      <div
        id="mobile-menu"
        className={`overflow-hidden border-t border-white/10 bg-navy-900 transition-[max-height] duration-300 lg:hidden ${
          open ? "max-h-[28rem]" : "max-h-0"
        }`}
      >
        <ul className="space-y-1 px-4 py-4">
          {navItems.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(item.href) ? "true" : undefined}
                className={`block rounded-lg px-3 py-3 font-display text-base font-semibold uppercase tracking-wide ${
                  isActive(item.href)
                    ? "bg-white/5 text-teal-400"
                    : "text-white/85 hover:bg-white/5"
                }`}
              >
                {item.label}
              </a>
            </li>
          ))}
          <li className="pt-2">
            <a
              href="/book"
              onClick={() => setOpen(false)}
              className="mb-2 flex items-center justify-center rounded-full border border-white/40 px-5 py-3 font-display font-semibold uppercase tracking-wide text-white"
            >
              Book Now
            </a>
            <a
              href={site.phoneHref}
              className="flex items-center justify-center gap-2 rounded-full bg-teal-500 px-5 py-3 font-display font-semibold text-white"
            >
              <PhoneIcon className="h-4 w-4" />
              {site.phoneDisplay}
            </a>
          </li>
        </ul>
      </div>
    </header>
  );
}
