import type { OrderItem } from "@features/sales/hooks/useOrders";

// One editable line of a sale: the product, how many units, and the unit price used for the total.
export interface EditableLine {
  productId: string;
  product: string;
  quantity: number;
  price: number;
}

// A sale whose lines include a combo cannot be edited line by line yet.
export function canEditLines(items: OrderItem[]): boolean {
  return items.every((item) => !item.comboId && Boolean(item.productId));
}

export function editableLinesOf(items: OrderItem[]): EditableLine[] {
  return items.map((item) => ({
    productId: String(item.productId),
    product: item.product,
    quantity: item.quantity,
    price: item.price,
  }));
}

// Same rules the server enforces, so the user sees the problem before saving. Returns null when valid.
export function validateLineEdit(rows: EditableLine[]): string | null {
  if (rows.length === 0) return "La venta necesita al menos un producto.";
  if (rows.some((row) => !row.productId)) return "Elegí un producto en cada línea.";
  if (new Set(rows.map((row) => row.productId)).size !== rows.length) {
    return "Un producto no puede repetirse en la venta.";
  }
  if (rows.some((row) => !(row.quantity > 0))) {
    return "Las cantidades deben ser mayores a cero.";
  }
  return null;
}

export function toLineEditPayload(rows: EditableLine[]) {
  return {
    items: rows.map((row) => ({
      productId: row.productId,
      product: row.product,
      quantity: row.quantity,
      price: row.price,
    })),
  };
}
