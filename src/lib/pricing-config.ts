import {
  addons,
  services,
  vehicleSizes,
  type Addon,
  type Service,
} from "@/lib/site";

export type PricingService = Service & { active?: boolean; sortOrder?: number };
export type PricingAddon = Addon & { active?: boolean; sortOrder?: number };

export type PricingConfig = {
  vehicleSizes: typeof vehicleSizes;
  services: PricingService[];
  addons: PricingAddon[];
};

export const defaultPricingConfig: PricingConfig = {
  vehicleSizes,
  services: services.map((service, index) => ({
    ...service,
    active: true,
    sortOrder: index,
  })),
  addons: addons.map((addon, index) => ({
    ...addon,
    active: true,
    sortOrder: index,
  })),
};

export function activePricing(config: PricingConfig): PricingConfig {
  return {
    vehicleSizes: config.vehicleSizes,
    services: config.services
      .filter((service) => service.active !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    addons: config.addons
      .filter((addon) => addon.active !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
  };
}
