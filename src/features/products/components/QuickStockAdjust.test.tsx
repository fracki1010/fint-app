import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import QuickStockAdjust from "./QuickStockAdjust";
import type { Product } from "@shared/types";

vi.mock("@features/products/hooks/useStockMovements", () => ({
  useStockMovements: () => ({ createMovement: vi.fn(), isCreating: false }),
}));

const product = { _id: "p1", name: "Lapicera", stock: 46, centralStock: 45, unitOfMeasure: "u." } as unknown as Product;

describe("QuickStockAdjust stock labels", () => {
  it("labels the tenant total and shows the central deposit next to it", () => {
    render(<QuickStockAdjust product={product} isOpen onClose={() => {}} />);

    expect(screen.getByText(/Total hoy hay/)).toBeInTheDocument();
    expect(screen.getByText(/Depósito central/)).toBeInTheDocument();
    expect(screen.getByText("45 u.")).toBeInTheDocument();
  });

  it("hides the central line when the list gave no central value (sucursal)", () => {
    const noCentral = { ...product, centralStock: undefined } as unknown as Product;
    render(<QuickStockAdjust product={noCentral} isOpen onClose={() => {}} />);

    expect(screen.queryByText(/Depósito central/)).not.toBeInTheDocument();
  });
});
