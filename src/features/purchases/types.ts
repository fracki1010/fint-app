import type { Client, Product, Supply } from "@shared/types";

// ── Compras (Purchases) ─────────────────────────────────────────────

export type PurchaseStatus = "DRAFT" | "CONFIRMED" | "RECEIVED" | "CANCELLED";

export type PaymentCondition =
  | "CASH"
  | "CREDIT"
  | "CREDIT_15"
  | "CREDIT_30"
  | "CREDIT_45"
  | "CREDIT_60"
  | "CREDIT_90";

export interface PurchaseItem {
  supply?: Supply | string;
  product?: Product | string;
  presentationId?: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
}

export type PaymentStatus = "PENDING" | "PAID" | "PARTIAL";

export interface Purchase {
  _id: string;
  supplier: Client | string;
  date: string;
  status: PurchaseStatus;
  paymentCondition: PaymentCondition;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  paidAt?: string | null;
  paidAmount?: number;
  subtotal: number;
  tax: number;
  total: number;
  notes: string;
  items: PurchaseItem[];
  receiptIds?: string[];
  createdBy?: string | null;
  receivedAt?: string | null;
  cancelledAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReceiptItem {
  product: string | Product;
  presentationId?: string;
  quantity: number;
  remittedQty?: number;
  differenceReason?: "falta" | "sobra" | "dañado" | "sustitución" | "otro" | "";
  notes?: string;
  unitCost: number;
  lineTotal: number;
}

export interface Receipt {
  _id: string;
  purchase: string;
  date: string;
  notes?: string;
  items: ReceiptItem[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ── Cuenta Corriente Proveedor (Debe / Haber) ───────────────────────

export type SupplierEntryType =
  | "CHARGE"
  | "PAYMENT"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE";

export interface SupplierAccountEntry {
  _id: string;
  supplier: string;
  date: string;
  type: SupplierEntryType;
  amount: number;
  sign: 1 | -1;
  purchase?: string | null;
  paymentMethod: string;
  reference: string;
  notes: string;
  createdBy?: string | null;
  createdAt?: string;
  // Reconciliation fields
  dueDate?: string | null;
  remainingAmount?: number | null;
  status?: "pending" | "partial" | "paid" | "cancelled" | null;
  allocations?: Array<{
    entryId: string;
    amount: number;
    date: string;
  }>;
}

export interface SupplierAccount {
  entries: SupplierAccountEntry[];
  balance: number;
  totalDebt?: number;
  totalPaid?: number;
  aging?: {
    current: number;
    days30: number;
    days60: number;
    days90plus: number;
  };
  pendingPurchases?: Array<{
    _id: string;
    date: string;
    total: number;
    paidAmount?: number;
    paymentStatus: string;
    paymentCondition: string;
    status: string;
  }>;
}

// ── Payment Orders (Órdenes de Pago) ─────────────────────────────────

export interface PaymentOrderItem {
  purchase: string;
  amount: number;
}

export interface PaymentOrder {
  _id: string;
  supplier: { _id: string; name: string; taxId?: string } | string;
  date: string;
  paymentMethod: string;
  reference: string;
  notes: string;
  status: "DRAFT" | "PAID" | "CANCELLED";
  items: PaymentOrderItem[];
  total: number;
  paidAt?: string;
  createdAt: string;
  createdBy?: { _id: string; fullName: string };
}
