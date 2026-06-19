import { CheckCircleIcon } from "@/components/icons";
import { whyChoosePoints } from "@/lib/site";

export default function WhyChooseUs() {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 py-20 sm:py-24">
      {/* Real wheel/water close-up texture, weighted to the left */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/wheel-wash.jpg"
        alt=""
        aria-hidden
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[20%_center] opacity-55"
      />
      {/* Scrim: teal glow on the image side, deep navy under the text (right) */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(55% 75% at 18% 50%, rgba(31,182,201,0.22) 0%, transparent 62%)," +
            "linear-gradient(90deg, rgba(6,13,20,0.35) 0%, rgba(6,13,20,0.55) 38%, rgba(6,13,20,0.92) 70%, #060d14 100%)," +
            "linear-gradient(180deg, rgba(6,13,20,0.4) 0%, transparent 25%, transparent 75%, rgba(6,13,20,0.6) 100%)",
        }}
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="lg:ml-auto lg:max-w-xl">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
            Why Choose Dr. Shiny?
          </p>
          <h2 className="font-display mt-3 text-3xl font-extrabold uppercase leading-tight text-white sm:text-4xl">
            We don&rsquo;t just wash cars,
            <br className="hidden sm:block" /> we care for them.
          </h2>

          <ul className="mt-8 space-y-4">
            {whyChoosePoints.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <CheckCircleIcon className="mt-0.5 h-6 w-6 shrink-0 text-teal-400" />
                <span className="text-white/85">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
