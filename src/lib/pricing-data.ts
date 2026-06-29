import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import {
  defaultPricingConfig,
  type PricingConfig,
} from "@/lib/pricing-config";

const PRICING_ID = "current";
const missingPricingTable = (error: { code?: string }) =>
  error.code === "PGRST205" || error.code === "42P01";

export async function getPricingConfig(): Promise<PricingConfig> {
  if (!supabaseConfigured) return defaultPricingConfig;

  const { data, error } = await getSupabase()
    .from("pricing_config")
    .select("config")
    .eq("id", PRICING_ID)
    .maybeSingle<{ config: PricingConfig }>();

  if (error) {
    if (!missingPricingTable(error)) {
      console.error("getPricingConfig failed", error);
    }
    return defaultPricingConfig;
  }

  return data?.config ?? defaultPricingConfig;
}

export async function savePricingConfig(
  config: PricingConfig,
  updatedBy?: string,
): Promise<void> {
  const { error } = await getSupabase().from("pricing_config").upsert({
    id: PRICING_ID,
    config,
    updated_at: new Date().toISOString(),
    updated_by: updatedBy || null,
  });

  if (error) {
    console.error("savePricingConfig failed", error);
    throw new Error("Could not save pricing.");
  }
}
