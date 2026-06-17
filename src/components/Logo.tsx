type LogoProps = {
  /** Stack the wordmark next to the mark. */
  className?: string;
  /** Hide the text wordmark and show only the icon mark. */
  markOnly?: boolean;
};

/**
 * Dr. Shiny logo: a stylized water-wave + sparkle mark beside the wordmark.
 */
export default function Logo({ className = "", markOnly = false }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        viewBox="0 0 48 48"
        className="h-9 w-9 shrink-0"
        role="img"
        aria-label="Dr. Shiny logo"
      >
        {/* wave */}
        <path
          d="M6 30c4-6 9-6 13-2 4 4 9 4 13-1 3.4-4 7.6-4.6 10-2.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          className="text-teal-400"
        />
        <path
          d="M6 37c4-5 9-5 13-1 4 3.5 9 3.5 13-1 3.4-3.6 7.6-4.2 10-2"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          className="text-teal-500"
        />
        {/* sparkles */}
        <path
          d="M33 9l1.3 3.4L38 13.7l-3.4 1.3L33 18l-1.3-3.4L28 13.7l3.7-1.3z"
          className="fill-teal-300"
        />
        <circle cx="22" cy="11" r="1.8" className="fill-teal-400" />
        <circle cx="41" cy="20" r="1.3" className="fill-teal-300" />
      </svg>

      {!markOnly && (
        <span className="leading-none">
          <span className="font-display block text-lg font-extrabold tracking-tight text-white">
            DR. SHINY
          </span>
          <span className="block text-[0.5rem] font-semibold uppercase tracking-[0.25em] text-teal-400">
            Car Wash &amp; Detailing
          </span>
        </span>
      )}
    </span>
  );
}
