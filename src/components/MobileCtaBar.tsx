import { PhoneIcon, CalendarIcon } from "@/components/icons";
import { site } from "@/lib/site";

/**
 * Persistent bottom CTA bar shown on mobile viewports only.
 * A standard high-conversion pattern for local service businesses.
 */
export default function MobileCtaBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy-900/95 backdrop-blur sm:hidden">
      <div className="grid grid-cols-2 gap-2 p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        <a
          href={site.phoneHref}
          className="font-display flex items-center justify-center gap-2 rounded-full border border-teal-500/60 py-3 text-sm font-semibold uppercase tracking-wide text-teal-400"
        >
          <PhoneIcon className="h-4 w-4" />
          Call Now
        </a>
        <a
          href="#contact"
          className="font-display flex items-center justify-center gap-2 rounded-full bg-teal-500 py-3 text-sm font-semibold uppercase tracking-wide text-white"
        >
          <CalendarIcon className="h-4 w-4" />
          Book Now
        </a>
      </div>
    </div>
  );
}
