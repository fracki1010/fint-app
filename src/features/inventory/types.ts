// ── Inventory Snapshots ─────────────────────────────────────────────────
export interface InventorySnapshotItem {
  productId: string;
  productName: string;
  sku: string;
  stock: number;
  costPrice: number;
  stockValue: number;
}

export interface InventorySnapshot {
  _id: string;
  snapshotDate: string;
  stockValue: number;
  productCount: number;
  items?: InventorySnapshotItem[];
  triggeredBy: "manual" | "auto_close";
  createdAt: string;
}

export interface InventorySnapshotListResponse {
  snapshots: InventorySnapshot[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
