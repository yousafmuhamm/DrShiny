import Button from "@/components/ui/Button";
import { CalendarIcon } from "@/components/icons";

export default function CtaBanner() {
  return (
    <section className="bg-navy-950 px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl rounded-2xl bg-cloud p-6 shadow-xl shadow-black/30 sm:p-8">
        <div className="flex flex-col items-center gap-6 text-center md:flex-row md:items-center md:gap-8 md:text-left">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-teal-500 text-white shadow-lg shadow-teal-500/25">
            <CalendarIcon className="h-8 w-8" />
          </span>
          <div className="md:flex-1">
            <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-600">
              Ready for that brand new feeling?
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold uppercase text-navy-900 sm:text-3xl">
              Book your appointment today
            </h2>
            <p className="mt-1 text-navy-900/60">
              It&rsquo;s fast, easy, and convenient.
            </p>
          </div>
          <Button href="/book" variant="light" className="shrink-0">
            Book Now
          </Button>
        </div>
      </div>
    </section>
  );
}
