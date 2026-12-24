import type { Combo, Product } from "@shared/types";

// A combo travels through the cart keyed like a product. Its id is the combo id, so it never collides with a product.
export function comboAsProduct(combo: Combo): Product {
  return {
    _id: combo._id,
    name: combo.name,
    price: combo.price,
    stock: 0,
    isActive: true,
  };
}

// Active combos whose name contains the query (at least 2 characters). Shorter queries match nothing.
export function filterCombos(combos: Combo[], query: string): Combo[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];

  return combos.filter(
    (combo) => combo.isActive && combo.name.toLowerCase().includes(needle),
  );
}

// "Incluye: Proteína x2, Creatina x1" for a cart line. Names come from the catalog: a combo keeps only product ids.
export function comboContentsText(
  combo: Combo,
  productNames: Map<string, string>,
  units = 1,
): string {
  const parts = combo.components.map(
    (component) =>
      `${component.name ?? productNames.get(component.productId) ?? "Producto"} x${component.quantity * units}`,
  );
  return `Incluye: ${parts.join(", ")}`;
}
