import type { Presentation, PriceTier, Product } from "@shared/types";

export interface QuickSaleItem {
  product: Product;
  presentation?: Presentation;
  quantity: number;
  priceTier?: PriceTier;
}
