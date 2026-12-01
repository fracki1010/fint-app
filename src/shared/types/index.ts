import { SVGProps } from "react";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

export interface Client {
  _id: string;
  name: string;
  phone: string;
  taxId?: string;
  /** @deprecated: Use account balance from entries */
  debt?: number;
  creditLimit?: number;
  email?: string;
  address?: string;
  fiscalAddress?: string;
  company?: string;
  notes?: string;
  priceList?: PriceTier;
  isActive?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Supplier {
  _id: string;
  name: string;
  company?: string;
  taxId?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  isActive?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Presentation {
  _id: string;
  sku?: string;
  barcode?: string;
  name: string;
  unitOfMeasure: string;
  price: number;
  cost?: number;
  equivalentQty: number;
  isActive?: boolean;
  priceTiers?: PriceTiers;
}

export type PriceTier =
  | "retail"
  | "wholesale"
  | "distributor"
  | "premium"
  | "especial";

export interface PriceTiers {
  retail?: number;
  wholesale?: number;
  distributor?: number;
  premium?: number;
  especial?: number;
}

export interface Product {
  _id: string;
  sku?: string;
  barcode?: string;
  name: string;
  description?: string;
  price: number;
  costPrice?: number;
  stock: number;
  minStock?: number;
  category?: string;
  categories?: string[];
  unitOfMeasure?: string;
  type?: "raw_material" | "finished" | "both";
  purchaseUnit?: string;
  purchaseEquivalentQty?: number;
  costLocked?: boolean;
  presentations?: Presentation[];
  matchedPresentation?: Presentation;
  defaultPresentationId?: string;
  priceTiers?: PriceTiers;
  isActive?: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// ── Insumos (Supplies) ──────────────────────────────────────────────

export type SupplyUnit =
  | "unidad"
  | "kg"
  | "g"
  | "litro"
  | "ml"
  | "metro"
  | "caja"
  | "paquete";

/** @deprecated Use `Product` with `type: "raw_material"` instead */
export interface Supply {
  _id: string;
  sku?: string | null;
  name: string;
  unit: SupplyUnit;
  currentStock: number;
  minStock: number;
  referenceCost: number;
  isActive: boolean;
  deletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type SupplyMovementType = "IN" | "OUT" | "ADJUST";

/** @deprecated Use `StockMovement` instead */
export interface SupplyMovement {
  _id: string;
  supply: Supply | string;
  type: SupplyMovementType;
  quantity: number;
  stockBefore: number;
  stockAfter: number;
  reason: string;
  sourceType: string;
  sourceId?: string | null;
  createdBy?: string | null;
  createdAt?: string;
}

// ── Cuenta Corriente Cliente ──────────────────────────────────────────

export type ClientEntryType =
  | "CHARGE"
  | "PAYMENT"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE";

export type ClientEntryStatus = "pending" | "partial" | "paid" | "cancelled";

export interface Allocation {
  entryId: string;
  amount: number;
  date: string;
}

export interface ClientAccountEntry {
  _id: string;
  client: string;
  date: string;
  type: ClientEntryType;
  amount: number;
  sign: 1 | -1;
  order?: string | null;
  paymentMethod: string;
  reference: string;
  notes: string;
  createdBy?: string | null;
  createdAt?: string;
  // --- Reconciliation Fields (PR 1: Core Reconciliation) ---
  dueDate?: string | null;
  remainingAmount?: number | null;
  status?: ClientEntryStatus | null;
  allocations?: Allocation[];
}

export interface CreditStatus {
  clientId: string;
  clientName: string;
  creditLimit: number;
  currentBalance: number;
  remainingCredit: number | null;
  utilizationPercentage: number;
  status: "ok" | "near_limit" | "over_limit" | "no_limit";
  isNearLimit: boolean;
  isOverLimit: boolean;
}

export type PaymentMethod =
  | "cash"
  | "card"
  | "mercadopago"
  | "transfer"
  | "naranja_x"
  | "uala"
  | "brubank"
  | "santander"
  | "supervielle"
  | "frances"
  | "bna"
  | "prex"
  | "cocos"
  | "galicia"
  | "lemon"
  | "astropay"
  | "modo"
  | "check"
  | "other";

// ── Settings ──────────────────────────────────────────────────────────

export interface PriceTierConfig {
  retail: { name: string; enabled: boolean; percentage?: number };
  wholesale: { name: string; enabled: boolean; percentage?: number };
  distributor: { name: string; enabled: boolean; percentage?: number };
  premium?: { name: string; enabled: boolean; percentage?: number };
  especial?: { name: string; enabled: boolean; percentage?: number };
}

// ── Bulk Import Types ─────────────────────────────────────────────────

export * from "./bulkImport";
