// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("@features/combos/hooks/useCombos", () => ({
  useCombos: () => ({ data: [], isLoading: false }),
  useComboMutations: () => ({
    create: { mutateAsync: vi.fn(), isPending: false },
    update: { mutateAsync: vi.fn(), isPending: false },
    deactivate: { mutateAsync: vi.fn(), isPending: false },
  }),
}));

vi.mock("@features/products/hooks/useProducts", () => ({
  useProducts: () => ({ products: [] }),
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
