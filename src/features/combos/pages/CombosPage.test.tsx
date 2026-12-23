// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { formatCurrency } from "@shared/utils/currency";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("@features/combos/hooks/useCombos", () => ({
  useCombos: () => ({ data: [], isLoading: false }),
  useComboMutations: () => ({
    create: { mutateAsync: vi.fn(), isPending: false },
    update: { mutateAsync: vi.fn(), isPending: false },
    deactivate: { mutateAsync: vi.fn(), isPending: false },
  }),
}));

const mockProducts = vi.hoisted(() => [
  { _id: "a", name: "Hamburguesa", price: 100, isActive: true },
  { _id: "b", name: "Papas", price: 50, isActive: true },
  {
    _id: "g",
    name: "Goma de borrar",
    price: 0,
    isActive: true,
    presentations: [
      {
        _id: "caja",
        name: "Caja x10",
        price: 80,
        equivalentQty: 10,
        unitOfMeasure: "unidad",
        isActive: true,
      },
    ],
  },
]);

vi.mock("@features/products/hooks/useProducts", () => ({
  useProducts: () => ({ products: mockProducts }),
}));

vi.mock("@features/settings/hooks/useSettings", () => ({
  useSettings: () => ({ settings: { currency: "ARS" } }),
}));

vi.mock("@features/notifications/components/AppToast", () => ({
  useAppToast: () => ({ showToast: vi.fn() }),
}));

import CombosPage from "./CombosPage";

describe("CombosPage create form", () => {
  it("opens the combo form in a drawer and closes it with Cancelar", () => {
    render(<CombosPage />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo combo/ }));

    expect(screen.getByRole("dialog", { name: "Nuevo combo" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the separate total, savings and a usable suggested price", () => {
    render(<CombosPage />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo combo/ }));

    const [first, second] = screen.getAllByLabelText(/^Producto \d$/);
    fireEvent.change(first, { target: { value: "a" } });
    fireEvent.change(second, { target: { value: "b" } });
    fireEvent.change(screen.getByLabelText("Cantidad del producto 2"), {
      target: { value: "2" },
    });

    const text = () => document.body.textContent ?? "";
    expect(text()).toContain("Por separado" + formatCurrency(200, "ARS"));
    expect(text()).toContain(
      "Precio " +
        formatCurrency(100, "ARS") +
        " × 1 = " +
        formatCurrency(100, "ARS"),
    );

    const priceInput = screen.getByLabelText(
      /Precio de venta/,
    ) as HTMLInputElement;
    fireEvent.change(priceInput, { target: { value: "150" } });
    expect(text()).toContain(formatCurrency(50, "ARS") + " (25%)");

    fireEvent.click(screen.getByRole("button", { name: "Usar" }));
    expect(priceInput.value).toBe("180");
  });

  it("prices a product by its presentation when its base price is zero", () => {
    render(<CombosPage />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo combo/ }));

    fireEvent.change(screen.getAllByLabelText(/^Producto \d$/)[0], {
      target: { value: "g" },
    });

    // The only sellable unit is the box, so it is chosen by default.
    const unit = screen.getByLabelText(
      "Presentación del producto 1",
    ) as HTMLSelectElement;
    expect(unit.value).toBe("caja");

    const text = () => document.body.textContent ?? "";
    expect(text()).toContain(
      "Precio " +
        formatCurrency(80, "ARS") +
        " × 1 = " +
        formatCurrency(80, "ARS"),
    );
    expect(text()).not.toContain("Precio " + formatCurrency(0, "ARS") + " × 1");
  });

  it("lays out each product row with a full-width select and a fixed-width quantity", () => {
    render(<CombosPage />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo combo/ }));

    const selects = screen.getAllByLabelText(/^Producto \d$/);
    expect(selects).toHaveLength(2);
    expect(selects[0].textContent).toContain("Elegí un producto");

    const quantity = screen.getByLabelText("Cantidad del producto 1");
    expect(quantity.className).toContain("w-24");
    expect(quantity.className).not.toContain("w-full");
  });
});
