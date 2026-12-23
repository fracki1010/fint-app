export interface ComboFormRow {
  productId: string;
  // Empty means the product's base unit; otherwise one of its presentations.
  presentationId?: string;
  quantity: number;
}

export interface ComboPayload {
  name: string;
  price: number;
  components: {
    productId: string;
    presentationId?: string;
    quantity: number;
  }[];
}

// Same rules the server enforces, so the user sees the problem before saving. Returns null when valid.
export function validateComboForm(
  name: string,
  price: number,
  rows: ComboFormRow[],
): string | null {
  if (!name.trim()) return "Ingresá un nombre para el combo.";
  if (!Number.isFinite(price) || price < 0)
    return "El precio debe ser mayor o igual a cero.";
  if (rows.length < 2) return "Un combo necesita al menos dos productos.";
  if (rows.some((row) => !row.productId))
    return "Elegí un producto en cada línea.";
  if (new Set(rows.map((row) => row.productId)).size !== rows.length) {
    return "Un producto no puede repetirse dentro del combo.";
  }
  if (rows.some((row) => !Number.isInteger(row.quantity) || row.quantity < 1)) {
    return "Las cantidades deben ser enteras y mayores a cero.";
  }
  return null;
}

export function toComboPayload(
  name: string,
  price: number,
  rows: ComboFormRow[],
): ComboPayload {
  return {
    name: name.trim(),
    price,
    components: rows.map((row) => ({
      productId: row.productId,
      ...(row.presentationId && { presentationId: row.presentationId }),
      quantity: row.quantity,
    })),
  };
}
