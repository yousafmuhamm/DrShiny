import { PinIcon } from "@/components/icons";
import { serviceAreas, site } from "@/lib/site";

export default function ServiceArea() {
  return (
    <section className="bg-navy-900 py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
            Service Area
          </p>
          <h2 className="font-display mt-3 text-3xl font-extrabold uppercase leading-tight text-white sm:text-4xl">
            We come to you across {site.city}
          </h2>
          <p className="mt-4 max-w-md text-white/70">
            Fully mobile — we bring the shine to your home, office, or driveway
            throughout {site.city} and the surrounding communities.
          </p>

          <ul className="mt-7 flex flex-wrap gap-2.5">
            {serviceAreas.map((area) => (
              <li
                key={area}
                className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm text-white/80"
              >
                <PinIcon className="h-3.5 w-3.5 text-teal-400" />
                {area}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-white/50">
            Don&rsquo;t see your neighborhood? Give us a call — chances are we
            cover it.
          </p>
        </div>

        {/* Simple stylized map graphic */}
        <div className="relative aspect-square w-full max-w-md justify-self-center overflow-hidden rounded-3xl border border-white/10 bg-navy-800">
          <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden>
            <defs>
              <radialGradient id="area-glow" cx="0.5" cy="0.45" r="0.55">
                <stop offset="0" stopColor="rgba(31,182,201,0.30)" />
                <stop offset="1" stopColor="transparent" />
              </radialGradient>
            </defs>
            <rect width="400" height="400" fill="#102330" />
            {/* grid roads */}
            <g stroke="#1e4254" strokeWidth="1.5">
              {[80, 160, 240, 320].map((y) => (
                <line key={`h${y}`} x1="0" y1={y} x2="400" y2={y} />
              ))}
              {[80, 160, 240, 320].map((x) => (
                <line key={`v${x}`} x1={x} y1="0" x2={x} y2="400" />
              ))}
            </g>
            {/* river */}
            <path
              d="M0 120 C120 160 180 90 280 140 C340 170 380 150 400 180"
              fill="none"
              stroke="#1697a8"
              strokeWidth="6"
              opacity="0.5"
            />
            {/* coverage glow */}
            <circle cx="200" cy="190" r="150" fill="url(#area-glow)" />
            <circle
              cx="200"
              cy="190"
              r="120"
              fill="none"
              stroke="#38c4d6"
              strokeDasharray="4 6"
              strokeWidth="2"
              opacity="0.6"
            />
          </svg>
          {/* center pin */}
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-teal-500 text-white shadow-lg shadow-teal-500/40">
              <PinIcon className="h-6 w-6" />
            </span>
          </span>
          <span className="font-display absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-navy-900/80 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur">
            {site.city}, {site.region}
          </span>
        </div>
      </div>
    </section>
  );
}
