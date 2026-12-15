import { describe, expect, it } from "vitest";
import type { Location } from "@features/locations/types";
import {
  resolveStockPlaceId,
  toPlaceStock,
} from "@features/sales/hooks/usePlaceStock";
import { getAvailableStock } from "@features/products/utils/stock";
import type { Product } from "@shared/types";

const places: Location[] = [
  {
    _id: "suc-1",
    name: "Valentin",
    kind: "sucursal",
    address: "",
    isActive: true,
  },
  {
    _id: "dep-1",
    name: "Depósito central",
    kind: "deposito",
    address: "",
    isActive: true,
  },
];

describe("resolveStockPlaceId", () => {
  it("keeps the chosen sucursal", () => {
    expect(resolveStockPlaceId("suc-1", places)).toBe("suc-1");
  });

  it("maps the central deposit (empty place) to the deposit id", () => {
    expect(resolveStockPlaceId("", places)).toBe("dep-1");
  });

  it("returns null when there is no active deposit", () => {
    expect(resolveStockPlaceId("", [])).toBeNull();
  });
});

describe("place stock availability", () => {
  const product = { _id: "p1", stock: 4 } as Product;

  it("uses the place stock instead of the company total", () => {
    const placeStock = toPlaceStock([
      { productId: "p1", name: "x", unitOfMeasure: "u", stock: 1 },
    ]);

    expect(getAvailableStock(product, undefined, placeStock)).toBe(1);
  });

  it("treats a product missing from the place as zero stock", () => {
    expect(getAvailableStock(product, undefined, new Map())).toBe(0);
  });
});
