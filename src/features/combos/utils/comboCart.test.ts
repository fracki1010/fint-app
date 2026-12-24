import { describe, expect, it } from "vitest";
import { comboAsProduct, comboContentsText, filterCombos } from "@features/combos/utils/comboCart";
import { validateCartStock } from "@features/products/utils/stock";
import { buildQuickSalePayload } from "@features/sales/hooks/useQuickSale";
import type { Combo, Product, QuickSaleItem } from "@shared/types";

const combo = (overrides: Partial<Combo> = {}): Combo => ({
  _id: "c-1",
  name: "Pack Mañana",
  price: 7000,
  components: [
    { productId: "p-1", quantity: 1 },
    { productId: "p-2", quantity: 2 },
  ],
  isActive: true,
  ...overrides,
});

const product = (overrides: Partial<Product> = {}): Product => ({
  _id: "p-9",
  name: "Suelto",
  price: 100,
  stock: 0,
  ...overrides,
});

describe("filterCombos", () => {
  it("matches active combos by name, ignoring case", () => {
    const list = [combo(), combo({ _id: "c-2", name: "Otro", isActive: false })];
    expect(filterCombos(list, "pack").map((c) => c._id)).toEqual(["c-1"]);
  });

  it("matches nothing under two characters", () => {
    expect(filterCombos([combo()], "p")).toEqual([]);
  });
});

describe("comboAsProduct", () => {
  it("keeps the combo id and price so the cart matches and prices it", () => {
    const asProduct = comboAsProduct(combo());
    expect(asProduct._id).toBe("c-1");
    expect(asProduct.price).toBe(7000);
  });
});

describe("cart stock with combos", () => {
  it("does not report a combo as out of stock", () => {
    const item = { product: comboAsProduct(combo()), combo: combo(), quantity: 50 };
    expect(validateCartStock([item], new Map())).toEqual([]);
  });

  it("still validates plain products", () => {
    const item = { product: product({ _id: "p-9", stock: 1 }), quantity: 3 };
    expect(validateCartStock([item]).map((e) => e.productId)).toEqual(["p-9"]);
  });
});

describe("buildQuickSalePayload with a combo line", () => {
  it("sends the combo id and price, without a productId", () => {
    const items: QuickSaleItem[] = [
      { product: comboAsProduct(combo()), combo: combo(), quantity: 2, priceTier: "retail" },
    ];
    const payload = buildQuickSalePayload({
      clientId: "cl-1",
      items,
      total: 14000,
      splits: [{ method: "cash", amount: 14000 } as never],
    });
    expect(payload.items).toEqual([
      { product: "Pack Mañana", comboId: "c-1", quantity: 2, price: 7000 },
    ]);
  });
});

describe("comboContentsText", () => {
  it("lists component names from the catalog with quantities scaled by units", () => {
    const names = new Map([["p-1", "Proteína"], ["p-2", "Creatina"]]);
    const c = combo({
      components: [
        { productId: "p-1", quantity: 2 },
        { productId: "p-2", quantity: 1 },
      ],
    });
    expect(comboContentsText(c, names, 3)).toBe("Incluye: Proteína x6, Creatina x3");
  });

  it("falls back to a generic name when the catalog does not have the product", () => {
    const c = combo({ components: [{ productId: "missing", quantity: 1 }] });
    expect(comboContentsText(c, new Map())).toBe("Incluye: Producto x1");
  });
});
