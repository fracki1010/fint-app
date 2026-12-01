import type { Product, Supply } from "@shared/types";

// ── Bill of Materials ────────────────────────────────────────────────

export interface BomIngredient {
  /** @deprecated Use `product` instead */
  supply?: Supply | string;
  product?: Product | string;
  presentationId?: string;
  quantity: number;
}

export interface BillOfMaterial {
  _id: string;
  name: string;
  product?: Product | string | null;
  presentationId?: string;
  yieldQuantity: number;
  ingredients: BomIngredient[];
  notes?: string;
  isActive: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/** @deprecated Use BillOfMaterial instead */
export type Recipe = BillOfMaterial;

/** @deprecated Use BomIngredient instead */
export type RecipeIngredient = BomIngredient;

export interface ProduceResult {
  billOfMaterial: { _id: string; name: string };
  /** @deprecated Use `billOfMaterial` instead */
  recipe: { _id: string; name: string };
  batchesProduced: number;
  unitsProduced: number;
  ingredientsUsed: number;
}

export interface ProductionLog {
  _id: string;
  billOfMaterial: string;
  billOfMaterialName: string;
  /** @deprecated Use `billOfMaterial` instead */
  recipe: string;
  /** @deprecated Use `billOfMaterialName` instead */
  recipeName: string;
  batchesProduced: number;
  unitsProduced: number;
  notes?: string;
  producedBy?: string | null;
  createdAt?: string;
}
