export type LocationKind = "deposito" | "sucursal";

export interface Location {
  _id: string;
  name: string;
  kind: LocationKind;
  address: string;
  isActive: boolean;
}

export interface LocationStockRow {
  productId: string;
  name: string;
  unitOfMeasure: string;
  stock: number;
}

// One page of a place stock. Totals cover the whole place, not only the page.
export interface LocationStockPage {
  items: LocationStockRow[];
  total: number;
  page: number;
  pages: number;
  totalProducts: number;
  totalUnits: number;
}

export interface CreateLocationInput {
  name: string;
  kind: LocationKind;
  address?: string;
}

export type TransferPaymentMethod =
  | "cash"
  | "card"
  | "transfer"
  | "mercadopago";

export interface TransferInput {
  fromLocationId: string;
  toLocationId: string;
  productId: string;
  quantity: number;
  // Only sent when the origin is a sucursal: were the products sold there already paid, and with what.
  paid?: boolean;
  paymentMethod?: TransferPaymentMethod;
}
