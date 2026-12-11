import {
  normalizePaymentSplits,
  type PaymentSplit,
} from "@features/sales/components/PaymentSummary";

import { describe, expect, it } from "vitest";
import {
  buildQuickSalePayload,
  getFinalizeBlockReason,
} from "@features/sales/hooks/useQuickSale";
import {
  Product,
  Presentation,
  QuickSaleItem,
  PriceTiers,
} from "@shared/types";

function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    _id: overrides._id || "p-1",
    name: overrides.name || "Producto",
    price: overrides.price ?? 100,
    stock: overrides.stock ?? 0,
    ...overrides,
  };
}

function buildPresentation(
  overrides: Partial<Presentation> = {},
): Presentation {
  return {
    _id: overrides._id || "pres-1",
    name: overrides.name || "Bolsa 20kg",
    unitOfMeasure: overrides.unitOfMeasure || "kg",
    price: overrides.price ?? 80,
    equivalentQty: overrides.equivalentQty ?? 20,
    ...overrides,
  };
}

function makeSplits(method: string, amount: number): PaymentSplit[] {
  return [{ method: method as PaymentSplit["method"], amount }];
}

describe("buildQuickSalePayload", () => {
  it("incluye presentationId en el payload cuando el item tiene presentacion", () => {
    const product = buildProduct({ _id: "p-1", name: "Alimento", price: 10 });
    const presentation = buildPresentation({ _id: "pres-1", price: 100 });
    const items: QuickSaleItem[] = [{ product, presentation, quantity: 3 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 300,
      splits: makeSplits("cash", 300),
    });

    expect(payload.items).toHaveLength(1);
    expect(payload.items[0].presentationId).toBe("pres-1");
    expect(payload.items[0].price).toBe(100);
    expect(payload.items[0].quantity).toBe(3);
  });

  it("no incluye presentationId cuando el item no tiene presentacion", () => {
    const product = buildProduct({ _id: "p-1", name: "Simple", price: 50 });
    const items: QuickSaleItem[] = [{ product, quantity: 2 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 100,
      splits: makeSplits("cash", 100),
    });

    expect(payload.items[0]).not.toHaveProperty("presentationId");
    expect(payload.items[0].price).toBe(50);
  });

  it("usa precio de producto como fallback cuando no hay presentacion", () => {
    const product = buildProduct({ _id: "p-2", name: "Otro", price: 75 });
    const items: QuickSaleItem[] = [{ product, quantity: 1 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 75,
      splits: makeSplits("transfer", 75),
    });

    expect(payload.items[0].price).toBe(75);
    expect(payload.notes).toBe("Pago rápido - transfer");
  });

  it("genera nota de efectivo cuando hay pago en cash", () => {
    const product = buildProduct({ _id: "p-1", name: "Alimento", price: 10 });
    const items: QuickSaleItem[] = [{ product, quantity: 1 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 10,
      splits: makeSplits("cash", 20),
    });

    expect(payload.notes).toBe("Pago rápido - Efectivo recibido: $20");
  });

  it("incluye multiples items con y sin presentacion", () => {
    const productA = buildProduct({ _id: "p-a", name: "A", price: 10 });
    const productB = buildProduct({ _id: "p-b", name: "B", price: 20 });
    const presB = buildPresentation({ _id: "pres-b", price: 180 });
    const items: QuickSaleItem[] = [
      { product: productA, quantity: 1 },
      { product: productB, presentation: presB, quantity: 2 },
    ];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 370,
      splits: makeSplits("cash", 400),
    });

    expect(payload.items).toHaveLength(2);
    expect(payload.items[0]).not.toHaveProperty("presentationId");
    expect(payload.items[1].presentationId).toBe("pres-b");
  });

  it("incluye paymentSplits en el payload", () => {
    const product = buildProduct({ _id: "p-1", name: "Alimento", price: 10 });
    const items: QuickSaleItem[] = [{ product, quantity: 1 }];
    const splits: PaymentSplit[] = [
      { method: "cash", amount: 500 },
      { method: "transfer", amount: 500 },
    ];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 1000,
      splits,
    });

    expect(payload.paymentSplits).toEqual(splits);
    expect(payload.paymentMethod).toBe("cash");
  });

  it("usa precio de tier mayorista cuando se especifica", () => {
    const priceTiers: PriceTiers = {
      retail: 100,
      wholesale: 80,
      distributor: 60,
    };
    const product = buildProduct({
      _id: "p-1",
      name: "Producto",
      price: 100,
      priceTiers,
    });
    const items: QuickSaleItem[] = [{ product, quantity: 2 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 160,
      splits: makeSplits("cash", 200),
      priceTier: "wholesale",
    });

    expect(payload.items[0].price).toBe(80);
  });

  it("usa precio de tier distribuidor cuando se especifica", () => {
    const priceTiers: PriceTiers = {
      retail: 100,
      wholesale: 80,
      distributor: 60,
    };
    const product = buildProduct({
      _id: "p-1",
      name: "Producto",
      price: 100,
      priceTiers,
    });
    const items: QuickSaleItem[] = [{ product, quantity: 1 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 60,
      splits: makeSplits("transfer", 60),
      priceTier: "distributor",
    });

    expect(payload.items[0].price).toBe(60);
  });

  it("hace fallback a retail cuando el tier solicitado no existe", () => {
    const priceTiers: PriceTiers = {
      retail: 100,
    };
    const product = buildProduct({
      _id: "p-1",
      name: "Producto",
      price: 100,
      priceTiers,
    });
    const items: QuickSaleItem[] = [{ product, quantity: 1 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 100,
      splits: makeSplits("cash", 100),
      priceTier: "wholesale", // Tier not available
    });

    expect(payload.items[0].price).toBe(100); // Falls back to retail
  });

  it("hace fallback a legacy price cuando no hay tiers definidos", () => {
    const product = buildProduct({ _id: "p-1", name: "Producto", price: 150 });
    const items: QuickSaleItem[] = [{ product, quantity: 1 }];

    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items,
      total: 150,
      splits: makeSplits("cash", 150),
      priceTier: "wholesale",
    });

    expect(payload.items[0].price).toBe(150); // Uses legacy price
  });

  it("marca la venta rápida como confirmada y entregada por defecto", () => {
    const product = buildProduct({ _id: "p-1", name: "Producto", price: 10 });
    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items: [{ product, quantity: 1 }],
      total: 10,
      splits: makeSplits("cash", 10),
    });

    expect(payload.salesStatus).toBe("Confirmada");
    expect(payload.deliveryStatus).toBe("Entregada");
  });

  it("usa el estado de venta y entrega configurados para ventas rápidas", () => {
    const product = buildProduct({ _id: "p-1", name: "Producto", price: 10 });
    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items: [{ product, quantity: 1 }],
      total: 10,
      splits: makeSplits("cash", 10),
      salesStatus: "Pendiente",
      deliveryStatus: "Pendiente",
    });

    expect(payload.salesStatus).toBe("Pendiente");
    expect(payload.status).toBe("Pendiente");
    expect(payload.deliveryStatus).toBe("Pendiente");
  });

  it("omits the place for users who sell from their own place", () => {
    const product = buildProduct({ _id: "p-1", name: "Producto", price: 10 });
    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items: [{ product, quantity: 1 }],
      total: 10,
      splits: makeSplits("cash", 10),
    });

    expect(payload).not.toHaveProperty("location");
  });

  it("sends the chosen sucursal, or an empty place for the central deposit", () => {
    const product = buildProduct({ _id: "p-1", name: "Producto", price: 10 });
    const base = {
      clientId: "client-1",
      items: [{ product, quantity: 1 }],
      total: 10,
      splits: makeSplits("cash", 10),
    };

    expect(
      buildQuickSalePayload({ ...base, location: "sucursal-1" }).location,
    ).toBe("sucursal-1");
    expect(buildQuickSalePayload({ ...base, location: "" }).location).toBe("");
  });
});

describe("payment amounts", () => {
  it("a single method always pays the whole total", () => {
    const next = normalizePaymentSplits(
      [{ method: "transfer", amount: 3 }],
      500,
    );

    expect(next).toEqual([{ method: "transfer", amount: 500 }]);
  });

  it("keeps the cash handed over, without charging it", () => {
    const payload = buildQuickSalePayload({
      clientId: "client-1",
      items: [
        {
          product: buildProduct({ _id: "p-1", name: "P", price: 500 }),
          quantity: 1,
        },
      ],
      total: 500,
      splits: normalizePaymentSplits(
        [{ method: "cash", amount: 0, received: 1000 }],
        500,
      ),
    });

    expect(payload.paymentSplits).toEqual([{ method: "cash", amount: 500 }]);
    expect(payload.notes).toBe("Pago rápido - Efectivo recibido: $1000");
  });

  it("with two methods, the first is typed and the second takes the rest", () => {
    const next = normalizePaymentSplits(
      [
        { method: "cash", amount: 200 },
        { method: "mercadopago", amount: 0 },
      ],
      500,
    );

    expect(next).toEqual([
      { method: "cash", amount: 200 },
      { method: "mercadopago", amount: 300 },
    ]);
  });

  it("never lets the typed first amount exceed the total", () => {
    const next = normalizePaymentSplits(
      [
        { method: "cash", amount: 900 },
        { method: "card", amount: 0 },
      ],
      500,
    );

    expect(next).toEqual([
      { method: "cash", amount: 500 },
      { method: "card", amount: 0 },
    ]);
  });
});

describe("getFinalizeBlockReason", () => {
  const ready = {
    itemCount: 1,
    hasMissingPrice: false,
    stockErrors: [],
    creditBlocked: false,
    remaining: 0,
    splitCount: 1,
    currency: "ARS",
  };

  it("returns null when the sale can be charged", () => {
    expect(getFinalizeBlockReason(ready)).toBeNull();
  });

  it("says what is missing when the payment does not cover the total", () => {
    expect(getFinalizeBlockReason({ ...ready, remaining: 26000 })).toBe(
      "Falta cobrar ARS 26000.00.",
    );
  });

  it("names the product that lacks stock", () => {
    expect(
      getFinalizeBlockReason({
        ...ready,
        stockErrors: [{ productName: "AB" }],
      }),
    ).toBe("Sin stock suficiente: AB.");
  });

  it("explains a blocked credit limit and an empty cart", () => {
    expect(getFinalizeBlockReason({ ...ready, creditBlocked: true })).toBe(
      "El cliente supera su límite de crédito.",
    );
    expect(getFinalizeBlockReason({ ...ready, itemCount: 0 })).toBe(
      "Agregá productos para cobrar.",
    );
  });
});
