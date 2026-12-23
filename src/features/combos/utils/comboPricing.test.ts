import { describe, expect, it } from "vitest";
import { comboPricing } from "./comboPricing";

const prices: Record<string, number> = { a: 100, b: 50 };
const priceOf = (id: string) => prices[id];

describe("comboPricing", () => {
  it("sums components at catalog price times quantity", () => {
    const result = comboPricing(
      [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 2 },
      ],
      priceOf,
      0,
    );

    expect(result.separateTotal).toBe(200);
  });

  it("reports savings and suggests a 10% lower price", () => {
    const result = comboPricing(
      [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 2 },
      ],
      priceOf,
      150,
    );

    expect(result.savings).toBe(50);
    expect(result.savingsRatio).toBeCloseTo(0.25);
    expect(result.suggestedPrice).toBe(180);
    expect(result.hint).toBeNull();
  });

  it("flags a combo that costs more than buying the products separately", () => {
    const result = comboPricing(
      [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 1 },
      ],
      priceOf,
      200,
    );

    expect(result.savings).toBe(-50);
    expect(result.hint).toBe("overpriced");
  });

  it("flags a combo with almost no savings", () => {
    const result = comboPricing(
      [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 1 },
      ],
      priceOf,
      148,
    );

    expect(result.hint).toBe("small-savings");
  });

  it("gives no hint until a combo price is entered", () => {
    const result = comboPricing(
      [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 1 },
      ],
      priceOf,
      0,
    );

    expect(result.hint).toBeNull();
  });

  it("treats rows with an unknown product as zero", () => {
    const result = comboPricing(
      [{ productId: "missing", quantity: 3 }],
      priceOf,
      10,
    );

    expect(result.separateTotal).toBe(0);
    expect(result.savingsRatio).toBe(0);
    expect(result.hint).toBeNull();
  });
});
