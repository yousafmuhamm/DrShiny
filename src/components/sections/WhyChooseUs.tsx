import { CheckCircleIcon } from "@/components/icons";
import { whyChoosePoints } from "@/lib/site";

export default function WhyChooseUs() {
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 py-20 sm:py-24">
      {/* Textured wheel/water close-up stand-in */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(60% 80% at 15% 50%, rgba(31,182,201,0.18) 0%, transparent 60%)," +
            "radial-gradient(50% 70% at 85% 30%, rgba(255,255,255,0.06) 0%, transparent 60%)," +
            "linear-gradient(120deg, #060d14 0%, #0d1c28 100%)",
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
