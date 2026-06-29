import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import Footer from "@/components/sections/Footer";
import BookingFlow from "@/components/booking/BookingFlow";
import {
  locationTypes,
  type LocationType,
  type VehicleSize,
} from "@/lib/booking";
import { activePricing } from "@/lib/pricing-config";
import { getPricingConfig } from "@/lib/pricing-data";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Book Now",
  description: `Book a mobile car wash or detailing appointment with ${site.name} in ${site.city}. Pick a time, choose your service, and reserve in minutes.`,
};

type BookSearchParams = {
  vehicle?: string | string[];
  service?: string | string[];
  location?: string | string[];
  location_type?: string | string[];
  priority?: string | string[];
};

const priorityLabels: Record<string, string> = {
  "full-refresh": "Complete refresh",
  "interior-focus": "Interior deep clean",
  "exterior-shine": "Exterior shine",
  "pet-hair-stains": "Pet hair or stains",
};

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<BookSearchParams>;
}) {
  const query = await searchParams;
  const requestedVehicle = firstValue(query.vehicle);
  const requestedService = firstValue(query.service);
  const requestedPriority = firstValue(query.priority);
  const pricing = activePricing(await getPricingConfig());

  const initialVehicle = pricing.vehicleSizes.some(
    (vehicle) => vehicle.id === requestedVehicle,
  )
    ? (requestedVehicle as VehicleSize)
    : "sedan";
  const initialTierId = pricing.services.some(
    (service) => service.id === requestedService,
  )
    ? requestedService
    : "";
  const initialAddress = firstValue(query.location).trim().slice(0, 120);
  const requestedLocationType = firstValue(query.location_type);
  const initialLocationType = locationTypes.some(
    (l) => l.id === requestedLocationType,
  )
    ? (requestedLocationType as LocationType)
    : "mobile";
  const initialPriority = priorityLabels[requestedPriority] ?? "";

  return (
    <>
      <header className="border-b border-white/10 bg-navy-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="Dr. Shiny home">
            <Logo />
          </Link>
          <Link
            href="/#services"
            className="font-display text-xs font-semibold uppercase tracking-wide text-white/70 transition-colors hover:text-teal-300"
          >
            ← Back to site
          </Link>
        </div>
      </header>

      <main className="bg-droplets min-h-[70vh] bg-navy-900 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-teal-400">
              Book in 3 steps
            </p>
            <h1 className="font-display mt-3 text-3xl font-extrabold uppercase leading-tight text-white sm:text-4xl">
              Reserve your detail
            </h1>
            <p className="mx-auto mt-3 max-w-md text-white/70">
              Pick your service, choose a time, and you&rsquo;re booked. Payment
              is collected in person once the job is complete.
            </p>
          </div>

          <BookingFlow
            pricing={pricing}
            initialVehicle={initialVehicle}
            initialTierId={initialTierId}
            initialLocationType={initialLocationType}
            initialAddress={initialAddress}
            initialPriority={initialPriority}
          />
        </div>
      </main>

      <Footer />
    </>
  );
}
