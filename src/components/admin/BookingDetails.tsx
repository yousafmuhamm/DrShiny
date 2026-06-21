/**
 * Read-only summary of a booking row, used in the requests queue, calendar
 * drawer, and bookings detail. Server-renderable (no client hooks).
 */
import {
  addons,
  locationTypes,
  minutesToLabel,
  vehicleSizes,
} from "@/lib/booking";
import type { BookingRow } from "@/lib/supabase";
import { formatUtcWhen, money } from "@/lib/admin-format";
import { estimateTotalCents, hasEstimatedTotal } from "@/lib/booking";
import type { VehicleSize } from "@/lib/booking";
import { PhoneIcon, MailIcon, PinIcon, ClockIcon } from "@/components/icons";

export default function BookingDetails({ booking }: { booking: BookingRow }) {
  const vehicleLabel =
    vehicleSizes.find((v) => v.id === booking.vehicle)?.label ?? booking.vehicle;
  const locationLabel =
    locationTypes.find((l) => l.id === booking.location_type)?.label ??
    booking.location_type;
  const addonLabels = booking.addons.map(
    (id) => addons.find((a) => a.id === id)?.label ?? id,
  );
  const total = estimateTotalCents(
    booking.service_id,
    booking.vehicle as VehicleSize,
    booking.addons,
  );
  const estimate = hasEstimatedTotal(booking.addons);

  return (
    <div className="space-y-4">
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <Item label="Service" value={`${booking.service_name} · ${vehicleLabel}`} />
        <Item
          label="When"
          value={formatUtcWhen(booking.start_at)}
          icon={<ClockIcon className="h-4 w-4" />}
        />
        <Item label="Location" value={locationLabel} />
        <Item label="Duration" value={minutesToLabel(booking.duration_minutes)} />
        {addonLabels.length > 0 && (
          <Item
            label="Add-ons"
            value={addonLabels.join(", ")}
            className="sm:col-span-2"
          />
        )}
        {booking.address && (
          <Item
            label="Address"
            value={booking.address}
            icon={<PinIcon className="h-4 w-4" />}
            className="sm:col-span-2"
          />
        )}
        {booking.notes && (
          <Item label="Notes" value={booking.notes} className="sm:col-span-2" />
        )}
      </div>

      <div className="rounded-xl bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Customer
        </p>
        <p className="mt-1 font-medium text-navy-900">{booking.name}</p>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          <a
            href={`tel:${booking.phone}`}
            className="inline-flex items-center gap-1.5 hover:text-teal-700"
          >
            <PhoneIcon className="h-4 w-4" />
            {booking.phone}
          </a>
          <a
            href={`mailto:${booking.email}`}
            className="inline-flex items-center gap-1.5 hover:text-teal-700"
          >
            <MailIcon className="h-4 w-4" />
            {booking.email}
          </a>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-sm text-slate-500">Estimated total</span>
        <span className="font-display text-lg font-extrabold text-teal-600">
          {estimate ? `From ${money(total)}` : money(total)}
        </span>
      </div>
      {estimate && (
        <p className="-mt-2 text-xs text-slate-400">
          Final price confirmed in person.
        </p>
      )}
    </div>
  );
}

function Item({
  label,
  value,
  icon,
  className = "",
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-navy-900">
        {icon && <span className="text-slate-400">{icon}</span>}
        {value}
      </p>
    </div>
  );
}
