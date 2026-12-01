import type { PriceTier } from "@shared/types";

export const DEFAULT_TIER_PERCENTAGES: Record<PriceTier, number> = {
  retail: 100,
  wholesale: 85,
  distributor: 75,
  premium: 120,
  especial: 90,
};
