import type { OrderItem } from "@features/sales/hooks/useOrders";

// Text for the components of a combo line: "Incluye: Proteina x2, Creatina x4". Null for any other line.
export function comboDetailText(item: OrderItem): string | null {
  if (!item.comboId || !item.components?.length) return null;

  const parts = item.components.map(
    (component) =>
      `${component.name ?? "Producto"} x${component.quantity * item.quantity}`,
  );
  return `Incluye: ${parts.join(", ")}`;
}
