import {
  ArrowRightIcon,
  CarIcon,
  ChevronDownIcon,
  PinIcon,
  ShieldIcon,
  SparkleIcon,
} from "@/components/icons";
import { services, vehicleSizes } from "@/lib/site";

const priorityOptions = [
  { value: "full-refresh", label: "A complete refresh" },
  { value: "interior-focus", label: "Interior deep clean" },
  { value: "exterior-shine", label: "Exterior shine" },
  { value: "pet-hair-stains", label: "Pet hair or stains" },
] as const;

const controlClass =
  "h-11 w-full rounded-xl border border-navy-900/10 bg-cloud pl-11 pr-10 text-sm font-medium text-navy-900 outline-none transition-[border-color,box-shadow,background-color] placeholder:text-navy-900/40 hover:bg-white focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10";

export function HeroBookingStarter() {
  return (
    <div className="animate-fade-in-up w-full rounded-2xl border border-white/50 bg-white/95 p-3.5 text-navy-900 shadow-[0_24px_70px_rgba(0,0,0,0.32)] backdrop-blur-xl sm:p-4">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-display text-sm font-extrabold uppercase tracking-wide text-navy-900">
            Start your booking
          </p>
          <p className="mt-0.5 text-xs text-navy-900/55">
            Tell us what you need—we’ll carry it into the booking form.
          </p>
        </div>
        <span className="rounded-full bg-teal-500/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-wide text-teal-700">
          Takes less than a minute
        </span>
      </div>

      <form
        action="/book"
        method="get"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[0.9fr_1.15fr_1.3fr_1.05fr_auto] lg:items-end"
      >
        <BookingSelect
          label="Your vehicle"
          name="vehicle"
          icon={<CarIcon className="h-5 w-5" />}
          defaultValue="sedan"
          options={vehicleSizes.map((vehicle) => ({
            value: vehicle.id,
            label: vehicle.label,
          }))}
        />
        <BookingSelect
          label="Service"
          name="service"
          icon={<SparkleIcon className="h-5 w-5" />}
          defaultValue="deluxe-detailing"
          options={services.map((service) => ({
            value: service.id,
            label: service.name,
          }))}
        />

        <label className="block">
          <span className="mb-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.12em] text-navy-900/55">
            Where are you?
          </span>
          <span className="relative block">
            <PinIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-600" />
            <input
              type="text"
              name="location"
              required
              maxLength={120}
              autoComplete="street-address"
              placeholder="Calgary address or area"
              className={`${controlClass} pr-4`}
            />
          </span>
        </label>

        <BookingSelect
          label="Main priority"
          name="priority"
          icon={<ShieldIcon className="h-5 w-5" />}
          defaultValue="full-refresh"
          options={[...priorityOptions]}
        />

        <button
          type="submit"
          className="font-display inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-teal-500/25 transition-all hover:-translate-y-0.5 hover:bg-teal-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 active:translate-y-0 sm:col-span-2 lg:col-span-1"
        >
          Start booking
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

function BookingSelect({
  label,
  name,
  icon,
  defaultValue,
  options,
}: {
  label: string;
  name: string;
  icon: React.ReactNode;
  defaultValue: string;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.12em] text-navy-900/55">
        {label}
      </span>
      <span className="relative block">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-600">
          {icon}
        </span>
        <select
          name={name}
          defaultValue={defaultValue}
          className={`${controlClass} appearance-none`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-900/40" />
      </span>
    </label>
  );
}
