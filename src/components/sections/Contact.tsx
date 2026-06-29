"use client";

import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import {
  PhoneIcon,
  MailIcon,
  PinIcon,
  ClockIcon,
  CheckCircleIcon,
} from "@/components/icons";
import { services, vehicleSizes, site, shopAddress } from "@/lib/site";

// To go live, create a Formspree form and set NEXT_PUBLIC_FORMSPREE_ENDPOINT
// (e.g. "https://formspree.io/f/xxxxxxx"). Until then the form runs in demo mode.
const FORMSPREE_ENDPOINT = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT ?? "";

type Status = "idle" | "submitting" | "success" | "error";

const contactRows = [
  { icon: PhoneIcon, label: site.phoneDisplay, href: site.phoneHref },
  { icon: MailIcon, label: site.email, href: `mailto:${site.email}` },
  {
    icon: PinIcon,
    label: shopAddress,
    href: `https://maps.google.com/?q=${encodeURIComponent(shopAddress)}`,
  },
  { icon: ClockIcon, label: site.hours },
];

const fieldClass =
  "w-full rounded-lg border border-navy-900/15 bg-white px-4 py-3 text-navy-900 placeholder:text-navy-900/40 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30";
const labelClass = "mb-1.5 block text-sm font-medium text-navy-900/80";

export default function Contact() {
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    const form = e.currentTarget;

    try {
      if (FORMSPREE_ENDPOINT) {
        const res = await fetch(FORMSPREE_ENDPOINT, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        });
        if (!res.ok) throw new Error("Request failed");
      } else {
        // Demo mode: no endpoint configured yet — simulate a successful send.
        await new Promise((r) => setTimeout(r, 600));
      }
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="scroll-mt-24 bg-navy-900 py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
        {/* Left: intro + contact details */}
        <div className="lg:col-span-2">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
            Book Now
          </p>
          <h2 className="font-display mt-3 text-3xl font-extrabold uppercase leading-tight text-white sm:text-4xl">
            Request your appointment
          </h2>
          <p className="mt-4 text-white/70">
            Tell us about your vehicle and we&rsquo;ll confirm your booking,
            usually within a couple of hours. Prefer to talk? Give us a call.
          </p>

          <ul className="mt-8 space-y-4">
            {contactRows.map(({ icon: Icon, label, href }) => (
              <li key={label} className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-500/15 text-teal-400">
                  <Icon className="h-5 w-5" />
                </span>
                {href ? (
                  <a
                    href={href}
                    {...(href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    className="text-white/85 transition-colors hover:text-teal-300"
                  >
                    {label}
                  </a>
                ) : (
                  <span className="text-white/85">{label}</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Right: form / confirmation */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl bg-cloud p-6 shadow-xl shadow-black/20 sm:p-8">
            {status === "success" ? (
              <div
                role="status"
                className="flex min-h-[24rem] flex-col items-center justify-center text-center"
              >
                <span className="grid h-16 w-16 place-items-center rounded-full bg-teal-500/15 text-teal-600">
                  <CheckCircleIcon className="h-9 w-9" />
                </span>
                <h3 className="font-display mt-5 text-2xl font-bold uppercase text-navy-900">
                  Request received!
                </h3>
                <p className="mt-2 max-w-sm text-navy-900/65">
                  Thanks for choosing {site.shortName}. We&rsquo;ll reach out
                  shortly to confirm your appointment. For anything urgent, call{" "}
                  <a
                    href={site.phoneHref}
                    className="font-semibold text-teal-600"
                  >
                    {site.phoneDisplay}
                  </a>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="font-display mt-6 text-sm font-semibold uppercase tracking-wide text-teal-600 hover:text-teal-700"
                >
                  Submit another request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className={labelClass}>
                      Full name
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Jane Doe"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className={labelClass}>
                      Phone
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="403-123-4567"
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@email.com"
                    className={fieldClass}
                  />
                </div>

                <div>
                  <label htmlFor="address" className={labelClass}>
                    Address / area
                  </label>
                  <input
                    id="address"
                    name="address"
                    type="text"
                    autoComplete="street-address"
                    placeholder="Neighborhood or full address in Calgary"
                    className={fieldClass}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="vehicle" className={labelClass}>
                      Vehicle type
                    </label>
                    <select
                      id="vehicle"
                      name="vehicle"
                      defaultValue=""
                      className={fieldClass}
                    >
                      <option value="" disabled>
                        Select size
                      </option>
                      {vehicleSizes.map((v) => (
                        <option key={v.id} value={v.label}>
                          {v.label}
                        </option>
                      ))}
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="service" className={labelClass}>
                      Service interested in
                    </label>
                    <select
                      id="service"
                      name="service"
                      defaultValue=""
                      className={fieldClass}
                    >
                      <option value="" disabled>
                        Select service
                      </option>
                      {services.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="date" className={labelClass}>
                    Preferred date
                  </label>
                  <input
                    id="date"
                    name="date"
                    type="date"
                    className={fieldClass}
                  />
                </div>

                {status === "error" && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    Something went wrong sending your request. Please try again
                    or call us at {site.phoneDisplay}.
                  </p>
                )}

                <Button
                  type="submit"
                  variant="light"
                  withArrow={false}
                  disabled={status === "submitting"}
                  className="w-full"
                >
                  {status === "submitting" ? "Sending…" : "Request Booking"}
                </Button>

                <p className="text-center text-xs text-navy-900/45">
                  By submitting you agree to be contacted about your booking.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
