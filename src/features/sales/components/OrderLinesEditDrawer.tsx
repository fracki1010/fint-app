import { useState } from "react";
import { ActionDrawer } from "@shared/components/ActionDrawer";
import { Product, PriceTier } from "@shared/types";
import { resolveProductPrice } from "@features/products/utils/priceResolver";
import { formatCurrency } from "@shared/utils/currency";
import { getErrorMessage } from "@shared/utils/errors";
import type { OrderItem } from "@features/sales/hooks/useOrders";
import {
  EditableLine,
  editableLinesOf,
  validateLineEdit,
} from "@features/sales/utils/orderLineEdit";

const inputClass =
  "w-full rounded-xl border border-divider/20 bg-content2 px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

interface OrderLinesEditDrawerProps {
  items: OrderItem[];
  products: Product[];
  priceList: PriceTier;
  currency: string;
  busy: boolean;
  onSave: (rows: EditableLine[]) => Promise<void>;
  onClose: () => void;
}

// Edits the products and quantities of a sale that is not delivered yet (KAN-32).
// Changing a product re-prices that line from the catalog; unchanged lines keep their stored price.
export function OrderLinesEditDrawer({
  items,
  products,
  priceList,
  currency,
  busy,
  onSave,
  onClose,
}: OrderLinesEditDrawerProps) {
  const [rows, setRows] = useState<EditableLine[]>(() => editableLinesOf(items));
  const [error, setError] = useState<string | null>(null);

  const updateRow = (index: number, patch: Partial<EditableLine>) => {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const changeProduct = (index: number, productId: string) => {
    const product = products.find((p) => p._id === productId);
    if (!product) return;
    updateRow(index, {
      productId: product._id,
      product: product.name,
      price: resolveProductPrice(product, priceList),
    });
  };

  const removeRow = (index: number) => {
    setRows((current) => current.filter((_, i) => i !== index));
  };

  const addRow = () => {
    setRows((current) => [...current, { productId: "", product: "", quantity: 1, price: 0 }]);
  };

  const submit = async () => {
    const problem = validateLineEdit(rows);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    try {
      await onSave(rows);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo guardar la edición."));
    }
  };

  const total = rows.reduce((sum, row) => sum + row.price * row.quantity, 0);

  return (
    <ActionDrawer
      busy={busy}
      busyText="Guardando líneas..."
      title="Editar productos de la venta"
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {rows.map((row, index) => (
          <div key={index} className="grid grid-cols-[1fr_6rem_auto] items-end gap-2">
            <label className="space-y-1 text-xs font-semibold text-default-500">
              Producto
              <select
                aria-label={`Producto de la línea ${index + 1}`}
                className={inputClass}
                value={row.productId}
                onChange={(e) => changeProduct(index, e.target.value)}
              >
                <option value="">Elegí un producto</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold text-default-500">
              Cantidad
              <input
                aria-label={`Cantidad de la línea ${index + 1}`}
                className={inputClass}
                inputMode="decimal"
                type="number"
                min={0}
                value={row.quantity}
                onChange={(e) => updateRow(index, { quantity: Number(e.target.value) })}
              />
            </label>
            <button
              aria-label={`Quitar la línea ${index + 1}`}
              className="min-h-11 rounded-xl px-3 text-sm font-semibold text-danger"
              type="button"
              onClick={() => removeRow(index)}
            >
              Quitar
            </button>
          </div>
        ))}

        <button className="min-h-11 text-sm font-semibold text-primary" type="button" onClick={addRow}>
          + Agregar producto
        </button>

        <p className="text-sm font-semibold text-foreground">
          Nuevo total: {formatCurrency(total, currency)}
        </p>

        {error && <p role="alert" className="text-xs font-semibold text-danger">{error}</p>}

        <button
          className="min-h-12 w-full rounded-xl bg-primary py-3 text-sm font-bold text-white disabled:opacity-50"
          disabled={busy}
          type="submit"
        >
          Guardar cambios
        </button>
      </form>
    </ActionDrawer>
  );
}
