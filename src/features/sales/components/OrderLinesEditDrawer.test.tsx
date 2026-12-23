import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OrderLinesEditDrawer } from "./OrderLinesEditDrawer";
import type { Product } from "@shared/types";

const products = [
  { _id: "p1", name: "Goma", price: 100, costPrice: 50 },
  { _id: "p2", name: "Lápiz", price: 40, costPrice: 20 },
] as unknown as Product[];

const items = [{ product: "Goma", productId: "p1", quantity: 2, price: 100 }];

describe("OrderLinesEditDrawer", () => {
  it("shows the stored lines and sends the edited quantity", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <OrderLinesEditDrawer
        items={items}
        products={products}
        priceList="retail"
        currency="ARS"
        busy={false}
        onSave={onSave}
        onClose={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText("Cantidad de la línea 1"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(onSave).toHaveBeenCalledWith([
      { productId: "p1", product: "Goma", quantity: 3, price: 100 },
    ]);
  });

  it("re-prices a line when the product changes", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <OrderLinesEditDrawer
        items={items}
        products={products}
        priceList="retail"
        currency="ARS"
        busy={false}
        onSave={onSave}
        onClose={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText("Producto de la línea 1"), { target: { value: "p2" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(onSave).toHaveBeenCalledWith([
      { productId: "p2", product: "Lápiz", quantity: 2, price: 40 },
    ]);
  });

  it("blocks saving when a quantity is not positive", () => {
    const onSave = vi.fn();
    render(
      <OrderLinesEditDrawer
        items={items}
        products={products}
        priceList="retail"
        currency="ARS"
        busy={false}
        onSave={onSave}
        onClose={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText("Cantidad de la línea 1"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Las cantidades deben ser mayores a cero.");
  });
});
