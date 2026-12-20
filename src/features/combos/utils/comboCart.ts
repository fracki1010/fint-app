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
