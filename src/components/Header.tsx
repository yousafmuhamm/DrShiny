"use client";

import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import { PhoneIcon, MenuIcon, CloseIcon } from "@/components/icons";
import { navItems, sectionIds, site } from "@/lib/site";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("home");

  // Introduce the compact glass header after leaving the hero's top edge.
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
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500 ease-out ${
        scrolled || open
          ? "border-white/10 bg-navy-950/60 shadow-[0_14px_40px_rgba(0,0,0,0.22)] backdrop-blur-xl supports-[backdrop-filter]:bg-navy-950/45"
          : "border-transparent bg-transparent"
      }`}
    >
      <nav
        aria-label="Primary"
        className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-[height] duration-500 ease-out sm:px-6 lg:px-8 ${
          scrolled || open ? "h-[4.5rem]" : "h-24 sm:h-28"
        }`}
      >
        <a
          href="#home"
          aria-label={`${site.name} — home`}
          className="shrink-0 self-start pt-2 sm:pt-3"
        >
          <Logo
            preload
            className={`transition-[width,filter] duration-500 ease-out [filter:drop-shadow(0_4px_16px_rgba(0,0,0,0.28))] ${
              scrolled || open
                ? "w-[4.5rem] sm:w-20"
                : "w-24 sm:w-32"
            }`}
          />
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
            href="https://app.squareup.com/gift/MLGPEYW1AY3KM/order"
            target="_blank"
            rel="noopener noreferrer"
            className="font-display hidden items-center rounded-full border border-teal-400/60 bg-teal-500/10 px-5 py-2.5 text-sm font-semibold uppercase tracking-wide text-teal-300 transition-colors hover:border-teal-400 hover:bg-teal-500/20 hover:text-teal-200 lg:inline-flex"
          >
            Buy Gift Cards
          </a>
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
        className={`overflow-hidden border-t border-white/10 bg-navy-950/90 backdrop-blur-xl transition-[max-height] duration-300 lg:hidden ${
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
              href="https://app.squareup.com/gift/MLGPEYW1AY3KM/order"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="mb-2 flex items-center justify-center rounded-full border border-teal-400/60 bg-teal-500/10 px-5 py-3 font-display font-semibold uppercase tracking-wide text-teal-300"
            >
              Buy Gift Cards
            </a>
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
