import Button from "@/components/ui/Button";
import {
  PhoneIcon,
  MailIcon,
  PinIcon,
  ClockIcon,
  CalendarIcon,
} from "@/components/icons";
import { site, shopAddress } from "@/lib/site";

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

export default function Contact() {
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
            Pick your service and a time online in under two minutes, or give us
            a call &mdash; we&rsquo;ll confirm your booking, usually within a
            couple of hours.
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

        {/* Right: book-online CTA */}
        <div className="lg:col-span-3">
          <div className="flex min-h-full flex-col items-center justify-center rounded-2xl bg-cloud p-8 text-center shadow-xl shadow-black/20 sm:p-12">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-teal-500 text-white shadow-lg shadow-teal-500/25">
              <CalendarIcon className="h-8 w-8" />
            </span>
            <h3 className="font-display mt-5 text-2xl font-extrabold uppercase text-navy-900 sm:text-3xl">
              Book online in minutes
            </h3>
            <p className="mt-3 max-w-md text-navy-900/65">
              Choose your service, vehicle size, and a time that works for you.
              No payment needed to book &mdash; you pay once the job is done and
              you&rsquo;re happy with the result.
            </p>
            <Button href="/book" variant="light" size="md" className="mt-7">
              Start your booking
            </Button>
            <p className="mt-5 text-sm text-navy-900/55">
              Prefer to talk? Call{" "}
              <a
                href={site.phoneHref}
                className="font-semibold text-teal-600 hover:text-teal-700"
              >
                {site.phoneDisplay}
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
