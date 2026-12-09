import type { Order } from "@features/sales/hooks/useOrders";
import type {
  SalesReturn,
  CreateSalesReturnPayload,
} from "@features/sales/hooks/useSalesReturns";

import { useMemo, useState } from "react";
import { Drawer, DrawerBody, DrawerContent } from "@heroui/drawer";
import { X } from "lucide-react";
import { formatCurrency } from "@shared/utils/currency";

const REFUND_METHODS = ["efectivo", "transferencia"] as const;

const round = (value: number) => Math.round(value * 100) / 100;

interface SalesReturnDrawerProps {
  isOpen: boolean;
  order: Order;
  returns: SalesReturn[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateSalesReturnPayload) => Promise<void>;
}

// Returns some units of a delivered sale. The client's debt goes down first; any excess is refunded.
// The server applies the same rule and is the one that decides.
export function SalesReturnDrawer({
  isOpen,
  order,
  returns,
  saving,
  onClose,
  onSubmit,
}: SalesReturnDrawerProps) {
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [refundMethod, setRefundMethod] = useState<string>(REFUND_METHODS[0]);

  // Units already returned per product, summed over the earlier returns of this sale.
  const returnedByProduct = useMemo(() => {
    const map = new Map<string, number>();

    for (const ret of returns) {
      for (const item of ret.items) {
        map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
      }
    }

    return map;
  }, [returns]);

  const lines = order.items.map((item) => {
    const productId = item.productId ? String(item.productId) : "";
    const available = productId
      ? item.quantity - (returnedByProduct.get(productId) || 0)
      : 0;
    const quantity = Number(quantities[productId] || 0);

    return { item, productId, available, quantity };
  });

  const selected = lines.filter((line) => line.quantity > 0);
  const exceedsStock = selected.some((line) => line.quantity > line.available);
  const total = round(
    selected.reduce((sum, line) => sum + line.quantity * line.item.price, 0),
  );

  const paid = round(
    (order.paymentSplits ?? []).reduce(
      (sum, split) => sum + Number(split.amount || 0),
      0,
    ),
  );
  const debt = Math.max(
    0,
    round(order.totalAmount - (order.returnedAmount ?? 0) - paid),
  );
  const credit = round(Math.min(total, debt));
  const refund = round(total - credit);

  const canSubmit = selected.length > 0 && !exceedsStock && !saving;

  const setQuantity = (productId: string, value: string) =>
    setQuantities((prev) => ({ ...prev, [productId]: value }));

  const close = () => {
    setQuantities({});
    setRefundMethod(REFUND_METHODS[0]);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      items: selected.map((line) => ({
        productId: line.productId,
        quantity: line.quantity,
      })),
      refundMethod,
    });
    setQuantities({});
  };

  return (
    <Drawer hideCloseButton isOpen={isOpen} placement="bottom" onClose={close}>
      <DrawerContent className="max-h-[92dvh] rounded-t-3xl bg-content1">
        <DrawerBody className="overflow-y-auto px-4 py-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Devolver productos
            </h2>
            <button
              aria-label="Cerrar"
              className="rounded-xl p-1.5 text-default-500 transition hover:bg-default-100"
              type="button"
              onClick={close}
            >
              <X size={18} />
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <ul className="space-y-2">
              {lines.map(({ item, productId, available }) => (
                <li
                  key={`${productId}-${item.product}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-divider/10 bg-content2/50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.product}
                    </p>
                    <p className="text-xs text-default-500">
                      {productId
                        ? `Disponible para devolver: ${available}`
                        : "Sin producto vinculado: no se puede devolver"}
                    </p>
                  </div>
                  <input
                    aria-label={`Cantidad a devolver de ${item.product}`}
                    className="corp-input w-20 text-center"
                    disabled={!productId || available <= 0}
                    max={available}
                    min={0}
                    step={1}
                    type="number"
                    value={quantities[productId] ?? ""}
                    onChange={(e) => setQuantity(productId, e.target.value)}
                  />
                </li>
              ))}
            </ul>

            {exceedsStock && (
              <p className="text-xs text-danger">
                Hay productos con más unidades que las disponibles.
              </p>
            )}

            <div className="space-y-1 rounded-xl bg-content2/50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-default-500">Total devuelto</span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(total)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-default-500">
                  Baja la deuda del cliente
                </span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(credit)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-default-500">
                  A reintegrar al cliente
                </span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(refund)}
                </span>
              </div>
            </div>

            {refund > 0 && (
              <div>
                <label
                  className="mb-1.5 block text-xs font-semibold text-default-500"
                  htmlFor="sales-return-refund-method"
                >
                  Forma de reintegro
                </label>
                <select
                  className="corp-input w-full"
                  id="sales-return-refund-method"
                  value={refundMethod}
                  onChange={(e) => setRefundMethod(e.target.value)}
                >
                  {REFUND_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
              disabled={!canSubmit}
              type="submit"
            >
              {saving ? "Registrando..." : "Registrar devolución"}
            </button>
          </form>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
