import { describe, expect, it } from "vitest";
import {
  canEditLines,
  editableLinesOf,
  toLineEditPayload,
  validateLineEdit,
} from "./orderLineEdit";
import type { OrderItem } from "@features/sales/hooks/useOrders";

const plainItem: OrderItem = { product: "Goma", productId: "p1", quantity: 2, price: 100 };
const comboItem: OrderItem = { product: "Kit", comboId: "c1", quantity: 1, price: 60 };

describe("order line edit", () => {
  it("refuses to edit sales that contain a combo", () => {
    expect(canEditLines([plainItem])).toBe(true);
    expect(canEditLines([plainItem, comboItem])).toBe(false);
  });

  it("keeps the stored line values as the editable rows", () => {
    expect(editableLinesOf([plainItem])).toEqual([
      { productId: "p1", product: "Goma", quantity: 2, price: 100 },
    ]);
  });

  it("rejects empty sales, repeated products and non-positive quantities", () => {
    expect(validateLineEdit([])).not.toBeNull();
    expect(
      validateLineEdit([
        { productId: "p1", product: "Goma", quantity: 1, price: 100 },
        { productId: "p1", product: "Goma", quantity: 1, price: 100 },
      ]),
    ).not.toBeNull();
    expect(
      validateLineEdit([{ productId: "p1", product: "Goma", quantity: 0, price: 100 }]),
    ).not.toBeNull();
  });

  it("accepts valid rows and builds the request body", () => {
    const rows = [{ productId: "p1", product: "Goma", quantity: 3, price: 100 }];
    expect(validateLineEdit(rows)).toBeNull();
    expect(toLineEditPayload(rows)).toEqual({
      items: [{ productId: "p1", product: "Goma", quantity: 3, price: 100 }],
    });
  });
});
