import Button from "@/components/ui/Button";
import Stars from "@/components/ui/Stars";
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
      className="relative isolate overflow-hidden bg-navy-900 pt-20"
    >
      {/* Background: moody navy gradient + car-spray glow + droplets */}
      <div
        aria-hidden
        className="bg-droplets absolute inset-0 -z-10"
        style={{
          backgroundColor: "#0a1620",
          backgroundImage:
            "radial-gradient(120% 90% at 78% 28%, rgba(31,182,201,0.20) 0%, transparent 55%)," +
            "radial-gradient(80% 60% at 95% 10%, rgba(255,255,255,0.10) 0%, transparent 60%)," +
            "linear-gradient(180deg, #0a1620 0%, #0a1620 70%, #0d1c28 100%)",
        }}
      />
      {/* Suggestive "car silhouette" sheen on the right (decorative) */}
      <div
        aria-hidden
        className="absolute right-0 top-24 -z-10 hidden h-[28rem] w-1/2 rounded-l-[40%] bg-gradient-to-l from-teal-500/10 to-transparent blur-2xl lg:block"
      />

      <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-8 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="max-w-xl">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
            {site.tagline}
          </p>

          <h1 className="font-display mt-4 text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
            We bring the
            <br />
            <span className="text-teal-400">luxury</span>
            <br />
            to you
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-white/75 sm:text-lg">
            Professional mobile car wash and detailing services in {site.city}.
            We come to you and make your car shine like new.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="#contact">Book Now</Button>
            <Button href="#services" variant="secondary" withArrow={false}>
              View Services
            </Button>
          </div>

          {/* Social proof */}
          <div className="mt-10 flex items-center gap-4">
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

        {/* Hero image stand-in: glossy detailing card */}
        <div className="relative hidden lg:block">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10 bg-navy-800 shadow-2xl shadow-black/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/gallery/after-3.svg"
              alt="A luxury car being detailed with water droplets glistening on the paint"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-900/60 to-transparent" />
            <div className="absolute bottom-5 left-5 rounded-xl bg-navy-900/80 px-4 py-3 backdrop-blur">
              <p className="font-display text-sm font-bold uppercase text-teal-400">
                Showroom shine
              </p>
              <p className="text-xs text-white/70">Right in your driveway</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
