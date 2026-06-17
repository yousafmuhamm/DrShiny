import Logo from "@/components/Logo";
import {
  PhoneIcon,
  MailIcon,
  PinIcon,
  ClockIcon,
  FacebookIcon,
  InstagramIcon,
  GoogleIcon,
} from "@/components/icons";
import { navItems, services, site } from "@/lib/site";

const quickLinks = navItems.filter(
  (item, i, arr) => arr.findIndex((x) => x.label === item.label) === i
);

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-navy-950 pb-28 pt-16 sm:pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              {site.city}&rsquo;s premium mobile car wash and detailing service.
              We bring the shine to you.
            </p>
            <div className="mt-5 flex gap-3">
              <a
                href={site.social.facebook}
                aria-label="Facebook"
                className="grid h-10 w-10 place-items-center rounded-full bg-white/5 text-white/80 transition-colors hover:bg-teal-500 hover:text-white"
              >
                <FacebookIcon className="h-5 w-5" />
              </a>
              <a
                href={site.social.instagram}
                aria-label="Instagram"
                className="grid h-10 w-10 place-items-center rounded-full bg-white/5 text-white/80 transition-colors hover:bg-teal-500 hover:text-white"
              >
                <InstagramIcon className="h-5 w-5" />
              </a>
              <a
                href={site.social.google}
                aria-label="Google Business Profile"
                className="grid h-10 w-10 place-items-center rounded-full bg-white/5 text-white/80 transition-colors hover:bg-teal-500 hover:text-white"
              >
                <GoogleIcon className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick links */}
          <nav aria-label="Footer">
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5">
              {quickLinks.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-white/60 transition-colors hover:text-teal-300"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Services */}
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">
              Services
            </h3>
            <ul className="mt-4 space-y-2.5">
              {services.map((s) => (
                <li key={s.id}>
                  <a
                    href="#services"
                    className="text-sm text-white/60 transition-colors hover:text-teal-300"
                  >
                    {s.name}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#services"
                  className="text-sm text-white/60 transition-colors hover:text-teal-300"
                >
                  Add-On Services
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">
              Contact Us
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-white/60">
              <li className="flex items-center gap-2.5">
                <PhoneIcon className="h-4 w-4 text-teal-400" />
                <a
                  href={site.phoneHref}
                  className="transition-colors hover:text-teal-300"
                >
                  {site.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MailIcon className="h-4 w-4 text-teal-400" />
                <a
                  href={`mailto:${site.email}`}
                  className="transition-colors hover:text-teal-300"
                >
                  {site.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <PinIcon className="h-4 w-4 text-teal-400" />
                {site.city}, {site.region}
              </li>
              <li className="flex items-center gap-2.5">
                <ClockIcon className="h-4 w-4 text-teal-400" />
                {site.hours}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-white/40">
          © {new Date().getFullYear()} {site.name}. All Rights Reserved.
        </div>
      </div>
    </footer>
  );
}
