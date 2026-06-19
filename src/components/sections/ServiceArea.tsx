import Image from "next/image";
import { PhoneIcon, PinIcon } from "@/components/icons";
import { site } from "@/lib/site";

export default function ServiceArea() {
  return (
    <section id="service-area" className="scroll-mt-20 bg-navy-900 py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div>
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
            Service Area
          </p>
          <h2 className="font-display mt-3 text-3xl font-extrabold uppercase leading-tight text-white sm:text-4xl">
            Calgary,
            <br /> fully covered.
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
            We bring premium mobile detailing to homes, offices, and driveways
            across {site.city} and nearby communities.
          </p>

          <div className="mt-7 flex max-w-md flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <span className="flex items-center gap-2 text-sm font-medium text-white/85">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-50 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal-400" />
              </span>
              Calgary-wide mobile service
            </span>
            <a
              href={site.phoneHref}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-300 transition-colors hover:text-white"
            >
              <PhoneIcon className="h-4 w-4" />
              Check your address
            </a>
          </div>
        </div>

        <div
          role="img"
          aria-label="Mobile detailing coverage map centered on Calgary, including Cochrane, Airdrie, Chestermere, and Okotoks"
          className="relative aspect-[4/3] w-full max-w-2xl justify-self-center overflow-hidden rounded-3xl border border-white/10 bg-navy-800 shadow-2xl shadow-black/25"
        >
          <div className="absolute left-5 top-5 z-10 flex items-center gap-2 rounded-full border border-white/10 bg-navy-950/70 px-3 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white/75 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-teal-400" />
            Mobile coverage
          </div>

          {/* Real Calgary arterial map. */}
          <Image
            src="/images/calgary-map.png"
            alt="Map of Calgary showing major arterial roads and rivers"
            fill
            sizes="(min-width: 1024px) 640px, 100vw"
            className="object-contain p-6 opacity-90 [filter:brightness(1.05)_contrast(1.05)]"
          />

          {/* Coverage radius overlay, drawn on top of the map. */}
          <svg
            viewBox="0 0 600 450"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="calgary-coverage" cx="50%" cy="50%" r="50%">
                <stop offset="0" stopColor="#38c4d6" stopOpacity="0.22" />
                <stop offset="0.72" stopColor="#1fb6c9" stopOpacity="0.1" />
                <stop offset="1" stopColor="#1fb6c9" stopOpacity="0.02" />
              </radialGradient>
              <filter id="coverage-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
            </defs>

            {/* Satellite-town coverage rings (overlap the Calgary radius). */}
            {[
              { cx: 150, cy: 105, r: 70 }, // Cochrane — NW
              { cx: 360, cy: 70, r: 64 }, // Airdrie — N
              { cx: 470, cy: 250, r: 64 }, // Chestermere — E
              { cx: 300, cy: 400, r: 70 }, // Okotoks — S
            ].map((c, i) => (
              <g key={i}>
                <circle
                  cx={c.cx}
                  cy={c.cy}
                  r={c.r}
                  fill="url(#calgary-coverage)"
                  opacity="0.8"
                />
                <circle
                  cx={c.cx}
                  cy={c.cy}
                  r={c.r}
                  fill="none"
                  stroke="#38c4d6"
                  strokeWidth="1.6"
                  strokeDasharray="3 7"
                  opacity="0.6"
                />
              </g>
            ))}

            {/* Calgary-wide coverage radius. */}
            <circle
              cx="300"
              cy="225"
              r="158"
              fill="#1fb6c9"
              opacity="0.1"
              filter="url(#coverage-glow)"
            />
            <circle cx="300" cy="225" r="158" fill="url(#calgary-coverage)" />
            <circle
              cx="300"
              cy="225"
              r="158"
              fill="none"
              stroke="#38c4d6"
              strokeWidth="2.5"
              strokeDasharray="4 8"
              opacity="0.85"
            />
          </svg>

          {/* Surrounding towns within the service area. */}
          {[
            { name: "Cochrane", left: "25%", top: "23.3%" },
            { name: "Airdrie", left: "60%", top: "15.6%" },
            { name: "Chestermere", left: "78.3%", top: "55.6%" },
            { name: "Okotoks", left: "50%", top: "88.9%" },
          ].map((town) => (
            <div
              key={town.name}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ left: town.left, top: town.top }}
            >
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-40 motion-reduce:animate-none" />
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-navy-900/70 bg-teal-300 shadow-[0_2px_8px_rgba(0,0,0,0.4)]" />
              </span>
              <span className="font-display mt-1.5 rounded-full bg-navy-950/80 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-white/85 shadow-md backdrop-blur-md">
                {town.name}
              </span>
            </div>
          ))}

          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
            <span className="grid h-14 w-14 place-items-center rounded-full border-4 border-navy-900/60 bg-teal-500 text-white shadow-[0_0_0_10px_rgba(31,182,201,0.12),0_16px_30px_rgba(0,0,0,0.35)]">
              <PinIcon className="h-7 w-7" />
            </span>
            <span className="font-display mt-2 rounded-full bg-navy-950/85 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-lg backdrop-blur-md">
              Calgary
            </span>
          </div>

          <p className="absolute bottom-4 left-1/2 w-[calc(100%-2rem)] -translate-x-1/2 text-center text-xs text-white/45">
            Coverage is confirmed when you book.
          </p>
        </div>
      </div>
    </section>
  );
}
