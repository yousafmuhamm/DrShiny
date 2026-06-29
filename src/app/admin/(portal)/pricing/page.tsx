import type { Metadata } from "next";
import { getPricingConfig } from "@/lib/pricing-data";
import { PageTitle } from "@/components/admin/ui";
import PricingEditor from "@/components/admin/PricingEditor";

export const metadata: Metadata = { title: "Pricing" };
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const config = await getPricingConfig();

  return (
    <div>
      <PageTitle
        title="Pricing"
        subtitle="Services, add-ons, prices, and booked time."
      />
      <PricingEditor initial={config} />
    </div>
  );
}
