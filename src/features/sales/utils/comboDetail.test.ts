import { describe, expect, it } from "vitest";
import type { OrderItem } from "@features/sales/hooks/useOrders";
import { comboDetailText } from "./comboDetail";

const base: OrderItem = { product: "Pack", quantity: 2, price: 20 };

describe("comboDetailText", () => {
  it("lists components scaled by the line quantity", () => {
    const item: OrderItem = {
      ...base,
      comboId: "c1",
      components: [
        { productId: "p1", name: "Proteina", quantity: 1 },
        { productId: "p2", name: "Creatina", quantity: 2 },
      ],
    };
    expect(comboDetailText(item)).toBe("Incluye: Proteina x2, Creatina x4");
  });

  it("returns null for a regular line", () => {
    expect(comboDetailText(base)).toBeNull();
  });
});
