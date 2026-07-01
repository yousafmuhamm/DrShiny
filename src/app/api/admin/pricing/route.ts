import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { savePricingConfig } from "@/lib/pricing-data";
import { supabaseConfigured } from "@/lib/supabase";
import type { PricingConfig } from "@/lib/pricing-config";
import type { VehicleSize } from "@/lib/site";

export const dynamic = "force-dynamic";

function duplicateId(items: { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size !== items.length;
}

function validatePricingConfig(config: PricingConfig): string | null {
  if (
    !Array.isArray(config.vehicleSizes) ||
    !Array.isArray(config.services) ||
    !Array.isArray(config.addons)
  ) {
    return "Invalid pricing config.";
  }
  if (!config.services.some((service) => service.active !== false)) {
    return "Keep at least one active service.";
  }
  if (duplicateId(config.services) || duplicateId(config.addons)) {
    return "Service and add-on IDs must be unique.";
  }
  const vehicleIds = config.vehicleSizes.map((vehicle) => vehicle.id as VehicleSize);
  for (const service of config.services) {
    if (!service.id || !service.name.trim()) return "Each service needs a name.";
    if (service.durationMinutes < 0) return "Service minutes cannot be negative.";
    for (const vehicleId of vehicleIds) {
      if ((service.prices[vehicleId] ?? 0) < 0) {
        return "Service prices cannot be negative.";
      }
      if ((service.durations?.[vehicleId] ?? 0) < 0) {
        return "Service minutes cannot be negative.";
      }
    }
  }
  for (const addon of config.addons) {
    if (!addon.id || !addon.label.trim()) return "Each add-on needs a name.";
    if (addon.addMinutes < 0) return "Add-on minutes cannot be negative.";
    if ((addon.priceCents ?? 0) < 0) return "Add-on prices cannot be negative.";
  }
  return null;
}

export async function PUT(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: { config?: PricingConfig };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const validationError = body.config ? validatePricingConfig(body.config) : null;
  if (!body.config || validationError) {
    return NextResponse.json(
      { error: validationError ?? "Invalid pricing config." },
      { status: 400 },
    );
  }

  try {
    await savePricingConfig(body.config, admin.userId);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save pricing." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
