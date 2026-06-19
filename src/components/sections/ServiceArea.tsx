import { PinIcon } from "@/components/icons";
import { serviceAreas, site } from "@/lib/site";

/** Pin positions are decorative (percent of the map square), not geographic. */
const areaPins = [
  { name: "Downtown", x: "49%", y: "50%", primary: true },
  { name: "Kensington", x: "33%", y: "31%" },
  { name: "Bridgeland", x: "66%", y: "35%" },
  { name: "Aspen Woods", x: "27%", y: "68%" },
  { name: "Mahogany", x: "71%", y: "70%" },
];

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

        {/* Stylized coverage map with labeled neighborhood pins */}
        <div className="relative aspect-square w-full max-w-md justify-self-center overflow-hidden rounded-3xl border border-white/10 bg-navy-800">
          <svg
            viewBox="0 0 400 400"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden
          >
            <defs>
              <radialGradient id="area-glow" cx="0.5" cy="0.5" r="0.6">
                <stop offset="0" stopColor="rgba(31,182,201,0.28)" />
                <stop offset="1" stopColor="transparent" />
              </radialGradient>
            </defs>
            <rect width="400" height="400" fill="#102330" />
            {/* organic road network (not a uniform grid) */}
            <g fill="none" stroke="#1e4254" strokeLinecap="round">
              <path d="M-10 90 C90 70 150 150 250 120 S360 70 410 110" strokeWidth="3" />
              <path d="M-10 250 C80 230 140 270 220 250 S350 290 410 250" strokeWidth="2.5" />
              <path d="M70 -10 C50 90 110 150 90 250 S140 360 120 410" strokeWidth="2.5" />
              <path d="M300 -10 C320 100 260 170 300 260 S270 360 300 410" strokeWidth="3" />
              <path d="M-10 330 C120 320 200 360 410 330" strokeWidth="1.5" opacity="0.7" />
              <path d="M40 40 C160 120 240 160 360 360" strokeWidth="1.5" opacity="0.6" />
            </g>
            {/* river */}
            <path
              d="M-10 160 C110 200 170 120 270 170 C330 200 380 185 410 210"
              fill="none"
              stroke="#1697a8"
              strokeWidth="7"
              opacity="0.45"
            />
            {/* coverage area */}
            <circle cx="200" cy="200" r="170" fill="url(#area-glow)" />
            <circle
              cx="200"
              cy="200"
              r="150"
              fill="none"
              stroke="#38c4d6"
              strokeDasharray="3 7"
              strokeWidth="2"
              opacity="0.5"
            />
          </svg>

          {/* Neighborhood pin markers (circular teal, matching the icon system) */}
          {areaPins.map((pin) => (
            <span
              key={pin.name}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: pin.x, top: pin.y }}
            >
              <span
                className={`grid place-items-center rounded-full bg-teal-500 text-white shadow-lg shadow-teal-500/40 ring-2 ring-navy-900/50 ${
                  pin.primary ? "h-10 w-10" : "h-7 w-7"
                }`}
              >
                <PinIcon className={pin.primary ? "h-5 w-5" : "h-3.5 w-3.5"} />
              </span>
              <span className="font-display mt-1 whitespace-nowrap rounded-full bg-navy-900/85 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-white backdrop-blur">
                {pin.name}
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
