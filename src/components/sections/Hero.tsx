import Stars from "@/components/ui/Stars";
import { HeroBookingStarter } from "@/components/HeroBookingStarter";
import { HeroVideoBackground } from "@/components/HeroVideoBackground";
import { site } from "@/lib/site";

const avatars = [
  { initials: "AM", color: "#1e5f8a" },
  { initials: "JT", color: "#9b1c2e" },
  { initials: "PK", color: "#137e8c" },
  { initials: "ER", color: "#5b3a8a" },
];

export default function Hero() {
  return (
    <section
      id="home"
      className="relative isolate flex min-h-screen items-center overflow-hidden bg-navy-900 pt-24 sm:pt-28"
    >
      {/* Full-bleed detailing reel. The original photograph remains as the
          loading and playback fallback poster. */}
      <HeroVideoBackground />
      {/* Cinematic scrim: dark on the left for legibility, teal glow on the
          right, deep fade into the trust bar below. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(90deg, #0a1620 0%, rgba(10,22,32,0.9) 28%, rgba(10,22,32,0.35) 58%, rgba(10,22,32,0.15) 100%)," +
            "radial-gradient(60% 55% at 82% 60%, rgba(31,182,201,0.22) 0%, transparent 70%)," +
            "linear-gradient(180deg, rgba(10,22,32,0.35) 0%, transparent 30%, transparent 58%, #0a1620 100%)",
        }}
      />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-3 px-4 pb-3 pt-3 sm:px-6 sm:pb-4 lg:px-8 lg:pt-4">
        <div className="grid items-end gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-xl">
            <p
              className="font-display animate-fade-in-up text-sm font-semibold uppercase tracking-[0.2em] text-teal-400"
              style={{ animationDelay: "0.05s" }}
            >
              {site.tagline}
            </p>

            <h1
              className="font-display animate-fade-in-up mt-4 text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl"
              style={{ animationDelay: "0.13s" }}
            >
              We bring the
              <br />
              <span className="text-teal-400 [text-shadow:0_2px_24px_rgba(31,182,201,0.35)]">
                luxury
              </span>
              <br />
              to you
            </h1>

            <p
              className="animate-fade-in-up mt-6 max-w-md text-base leading-relaxed text-white/75 sm:text-lg"
              style={{ animationDelay: "0.24s" }}
            >
              Professional mobile car wash and detailing services in {site.city}.
              We come to you and make your car shine like new.
            </p>
          </div>

          {/* Right-aligned above the booking window on desktop; naturally
              stacks above it on smaller screens. */}
          <div
            className="animate-fade-in-up flex items-center gap-4 lg:justify-self-end lg:pb-2"
            style={{ animationDelay: "0.33s" }}
          >
            <ul className="flex -space-x-3">
              {avatars.map((a) => (
                <li
                  key={a.initials}
                  className="grid h-10 w-10 place-items-center rounded-full border-2 border-navy-900 text-xs font-semibold text-white"
                  style={{ backgroundColor: a.color }}
                  aria-hidden
                >
                  {a.initials}
                </li>
              ))}
            </ul>
            <div>
              <Stars rating={5} />
              <p className="text-sm font-medium text-white/80">
                500+ Happy Customers
              </p>
            </div>
          </div>
        </div>

        <HeroBookingStarter />
      </div>
    </section>
  );
}
