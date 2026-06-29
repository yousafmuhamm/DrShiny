import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBooking, getCustomer } from "@/lib/admin-data";
import { supabaseConfigured } from "@/lib/supabase";
import {
  type VehicleSize,
} from "@/lib/booking";
import { activePricing } from "@/lib/pricing-config";
import { getPricingConfig } from "@/lib/pricing-data";
import { Card, CardHeader, PageTitle } from "@/components/admin/ui";
import NewInvoiceForm, {
  type InvoiceSeed,
} from "@/components/admin/NewInvoiceForm";

export const metadata: Metadata = { title: "New invoice" };
export const dynamic = "force-dynamic";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ booking?: string; customer?: string }>;
}) {
  const params = await searchParams;
  if (!supabaseConfigured) notFound();
  const pricing = activePricing(await getPricingConfig());

  let seed: InvoiceSeed = { lineItems: [{ description: "", quantity: 1, unitCents: 0 }] };

  if (params.booking) {
    const b = await getBooking(params.booking);
    if (b) {
      const vehicleLabel =
        pricing.vehicleSizes.find((v) => v.id === b.vehicle)?.label ?? b.vehicle;
      const service = pricing.services.find((s) => s.id === b.service_id);
      const addonTotal = b.addons.reduce((sum, id) => {
        const addon = pricing.addons.find((a) => a.id === id);
        return sum + (addon?.priceCents ?? 0);
      }, 0);
      const est = service
        ? service.prices[b.vehicle as VehicleSize] * 100 + addonTotal
        : 0;
      seed = {
        bookingId: b.id,
        customerId: b.customer_id ?? undefined,
        customerName: b.name,
        customerEmail: b.email,
        customerPhone: b.phone,
        lineItems: [
          {
            description: `${b.service_name} (${vehicleLabel})`,
            quantity: 1,
            unitCents: est,
          },
        ],
      };
    }
  } else if (params.customer) {
    const c = await getCustomer(params.customer);
    if (c) {
      seed = {
        customerId: c.id,
        customerName: c.name || c.email,
        customerEmail: c.email,
        customerPhone: c.phone || undefined,
        lineItems: [{ description: "", quantity: 1, unitCents: 0 }],
      };
    }
  }

  return (
    <div>
      <PageTitle
        title="New invoice"
        subtitle={seed.customerName ? `For ${seed.customerName}` : undefined}
        action={
          <Link
            href="/admin/billing"
            className="text-sm font-semibold text-slate-500 hover:text-navy-900"
          >
            ← Back to billing
          </Link>
        }
      />
      <Card className="max-w-2xl">
        <CardHeader title="Invoice details" subtitle="Prices are in CAD." />
        <div className="p-5">
          <NewInvoiceForm seed={seed} />
        </div>
      </Card>
    </div>
  );
}
