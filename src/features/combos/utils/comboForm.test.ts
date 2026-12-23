import { describe, expect, it } from "vitest";
import { toComboPayload, validateComboForm } from "./comboForm";

const rows = [
  { productId: "p1", quantity: 1 },
  { productId: "p2", quantity: 2 },
];

describe("validateComboForm", () => {
  it("accepts a combo with two distinct products", () => {
    expect(validateComboForm("Pack", 20, rows)).toBeNull();
  });

  it("requires a name", () => {
    expect(validateComboForm("   ", 20, rows)).toBe(
      "Ingresá un nombre para el combo.",
    );
  });

  it("rejects a negative or missing price", () => {
    expect(validateComboForm("Pack", -1, rows)).toBe(
      "El precio debe ser mayor o igual a cero.",
    );
    expect(validateComboForm("Pack", Number.NaN, rows)).toBe(
      "El precio debe ser mayor o igual a cero.",
    );
  });

  it("needs at least two products", () => {
    expect(validateComboForm("Pack", 20, [rows[0]])).toBe(
      "Un combo necesita al menos dos productos.",
    );
  });

  it("rejects an empty line and repeated products", () => {
    expect(
      validateComboForm("Pack", 20, [rows[0], { productId: "", quantity: 1 }]),
    ).toBe("Elegí un producto en cada línea.");
    expect(
      validateComboForm("Pack", 20, [
        rows[0],
        { productId: "p1", quantity: 1 },
      ]),
    ).toBe("Un producto no puede repetirse dentro del combo.");
  });

  it("rejects quantities that are not whole numbers above zero", () => {
    expect(
      validateComboForm("Pack", 20, [
        rows[0],
        { productId: "p2", quantity: 0 },
      ]),
    ).toBe("Las cantidades deben ser enteras y mayores a cero.");
    expect(
      validateComboForm("Pack", 20, [
        rows[0],
        { productId: "p2", quantity: 1.5 },
      ]),
    ).toBe("Las cantidades deben ser enteras y mayores a cero.");
  });
});

describe("toComboPayload", () => {
  it("trims the name and keeps only the fields the server reads", () => {
    expect(toComboPayload("  Pack  ", 20, rows)).toEqual({
      name: "Pack",
      price: 20,
      components: [
        { productId: "p1", quantity: 1 },
        { productId: "p2", quantity: 2 },
      ],
    });
  });
});

describe("toComboPayload presentations", () => {
  it("sends the presentation only for rows that sell one", () => {
    const payload = toComboPayload("Kit", 60, [
      { productId: "g", presentationId: "caja", quantity: 1 },
      { productId: "b", quantity: 2 },
    ]);
    expect(payload.components).toEqual([
      { productId: "g", presentationId: "caja", quantity: 1 },
      { productId: "b", quantity: 2 },
    ]);
  });
});
