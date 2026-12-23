import { useCallback, useMemo, useState } from "react";
import { Button } from "@heroui/button";
import { Boxes, Pencil, Plus, Trash2 } from "lucide-react";
import { ActionDrawer } from "@shared/components/ActionDrawer";
import { ConfirmModal } from "@shared/components/ConfirmModal";
import { useAppToast } from "@features/notifications/components/AppToast";
import { useProducts } from "@features/products/hooks/useProducts";
import { useSettings } from "@features/settings/hooks/useSettings";
import { useCombos, useComboMutations } from "@features/combos/hooks/useCombos";
import {
  ComboFormRow,
  toComboPayload,
  validateComboForm,
} from "@features/combos/utils/comboForm";
import { formatCurrency } from "@shared/utils/currency";
import {
  COMBO_SUGGESTED_DISCOUNT,
  comboPricing,
} from "@features/combos/utils/comboPricing";
import { getErrorMessage } from "@shared/utils/errors";
import type { Combo, Product } from "@shared/types";

interface UnitOption {
  value: string;
  label: string;
  price: number;
}

// The units a product can be sold as in a combo: its base unit (when it has a price or no
// presentations) and each active presentation.
const unitOptionsOf = (product: Product): UnitOption[] => {
  const presentations = (product.presentations ?? []).filter(
    (p) => p.isActive !== false,
  );
  const options: UnitOption[] = [];
  if ((product.price ?? 0) > 0 || presentations.length === 0) {
    options.push({
      value: "",
      label: "Unidad base",
      price: product.price ?? 0,
    });
  }
  for (const p of presentations) {
    options.push({ value: String(p._id), label: p.name, price: p.price ?? 0 });
  }
  return options;
};

const blankRows = (): ComboFormRow[] => [
  { productId: "", quantity: 1 },
  { productId: "", quantity: 1 },
];

const inputClass =
  "w-full rounded-xl border border-divider/20 bg-content2 px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

export default function CombosPage() {
  const { data: combos = [], isLoading } = useCombos(true);
  const { products } = useProducts();
  const { create, update, deactivate } = useComboMutations();
  const { showToast } = useAppToast();
  const { settings } = useSettings();
  const currency = settings?.currency || "USD";

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products],
  );
  const productNames = useMemo(
    () => new Map(products.map((p) => [String(p._id), p.name])),
    [products],
  );

  const productById = useMemo(
    () => new Map(products.map((p) => [String(p._id), p])),
    [products],
  );

  const priceOf = useCallback(
    (productId: string, presentationId?: string) => {
      const product = productById.get(productId);
      if (!product) return undefined;
      if (!presentationId) return product.price;
      return product.presentations?.find(
        (p) => String(p._id) === presentationId,
      )?.price;
    },
    [productById],
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Combo | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [rows, setRows] = useState<ComboFormRow[]>(blankRows);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDeactivate, setToDeactivate] = useState<Combo | null>(null);

  const pricing = useMemo(
    () => comboPricing(rows, priceOf, Number(price)),
    [rows, price, priceOf],
  );

  const closeForm = () => setFormOpen(false);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setPrice("");
    setRows(blankRows());
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (combo: Combo) => {
    setEditing(combo);
    setName(combo.name);
    setPrice(String(combo.price));
    setRows(
      combo.components.map((c) => ({
        productId: String(c.productId),
        presentationId: c.presentationId ? String(c.presentationId) : "",
        quantity: c.quantity,
      })),
    );
    setFormError(null);
    setFormOpen(true);
  };

  const updateRow = (index: number, patch: Partial<ComboFormRow>) =>
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );

  const save = async () => {
    const priceValue = Number(price);
    const error = validateComboForm(name, priceValue, rows);
    if (error) {
      setFormError(error);
      return;
    }
    const payload = toComboPayload(name, priceValue, rows);
    try {
      if (editing) {
        await update.mutateAsync({ id: editing._id, payload });
      } else {
        await create.mutateAsync(payload);
      }
      setFormOpen(false);
      showToast({
        variant: "success",
        message: editing ? "Combo actualizado" : "Combo creado",
      });
    } catch (err) {
      setFormError(getErrorMessage(err, "No se pudo guardar el combo."));
    }
  };

  const confirmDeactivate = async () => {
    if (!toDeactivate) return;
    try {
      await deactivate.mutateAsync(toDeactivate._id);
      showToast({ variant: "success", message: "Combo desactivado" });
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "No se pudo desactivar el combo."),
      });
    } finally {
      setToDeactivate(null);
    }
  };

  const componentsText = (combo: Combo) =>
    combo.components
      .map(
        (c) =>
          `${productNames.get(String(c.productId)) ?? c.name ?? "Producto"} x${c.quantity}`,
      )
      .join(" + ");

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Combos</h1>
          <p className="text-xs text-default-400">
            Cada venta de un combo descuenta el stock de sus productos.
          </p>
        </div>
        <Button
          color="primary"
          size="sm"
          startContent={<Plus size={16} />}
          onPress={openCreate}
        >
          Nuevo combo
        </Button>
      </div>

      {isLoading && (
        <p className="text-sm text-default-400">Cargando combos…</p>
      )}

      {!isLoading && combos.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-default-400">
          <Boxes size={32} />
          <p className="text-sm">Todavía no hay combos. Creá el primero.</p>
        </div>
      )}

      <div className="space-y-2">
        {combos.map((combo) => (
          <div
            key={combo._id}
            className="flex items-center justify-between gap-3 rounded-xl bg-content2 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{combo.name}</p>
              <p className="truncate text-xs text-default-400">
                {componentsText(combo)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-sm font-bold">
                {formatCurrency(combo.price, currency)}
              </span>
              <Button
                isIconOnly
                size="sm"
                variant="flat"
                aria-label="Editar combo"
                onPress={() => openEdit(combo)}
              >
                <Pencil size={14} />
              </Button>
              <Button
                isIconOnly
                size="sm"
                variant="flat"
                color="danger"
                aria-label="Desactivar combo"
                onPress={() => setToDeactivate(combo)}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {formOpen && (
        <ActionDrawer
          busy={create.isPending || update.isPending}
          busyText={editing ? "Guardando combo..." : "Creando combo..."}
          title={editing ? "Editar combo" : "Nuevo combo"}
          onClose={closeForm}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <label className="space-y-1 text-xs font-semibold text-default-500">
              Nombre
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="space-y-1 text-xs font-semibold text-default-500">
              Precio de venta
              <input
                className={inputClass}
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>

            <p className="text-xs font-semibold text-default-500">Productos</p>
            {rows.map((row, index) => (
              <div
                key={index}
                className="space-y-2 rounded-xl border border-divider/20 p-3"
              >
                <select
                  className={inputClass}
                  aria-label={`Producto ${index + 1}`}
                  value={row.productId}
                  onChange={(e) => {
                    const product = productById.get(e.target.value);
                    const first = product
                      ? unitOptionsOf(product)[0]
                      : undefined;
                    updateRow(index, {
                      productId: e.target.value,
                      presentationId: first?.value ?? "",
                    });
                  }}
                >
                  <option value="">Elegí un producto</option>
                  {activeProducts.map((product) => (
                    <option
                      key={String(product._id)}
                      value={String(product._id)}
                    >
                      {product.name}
                    </option>
                  ))}
                </select>
                {(() => {
                  const product = productById.get(row.productId);
                  const options = product ? unitOptionsOf(product) : [];
                  // Show the picker whenever there is a presentation to choose, even alone.
                  if (options.length < 2 && !options.some((o) => o.value))
                    return null;
                  return (
                    <select
                      className={inputClass}
                      aria-label={`Presentación del producto ${index + 1}`}
                      value={row.presentationId ?? ""}
                      onChange={(e) =>
                        updateRow(index, { presentationId: e.target.value })
                      }
                    >
                      {options.map((option) => (
                        <option
                          key={option.value || "base"}
                          value={option.value}
                        >
                          {option.label} ·{" "}
                          {formatCurrency(option.price, currency)}
                        </option>
                      ))}
                    </select>
                  );
                })()}
                <p className="text-xs text-default-500">
                  {priceOf(row.productId, row.presentationId) !== undefined
                    ? `Precio ${formatCurrency(priceOf(row.productId, row.presentationId) ?? 0, currency)} × ${row.quantity} = ${formatCurrency((priceOf(row.productId, row.presentationId) ?? 0) * row.quantity, currency)}`
                    : "Elegí un producto para ver su precio"}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-default-500">
                    Cantidad
                  </span>
                  <input
                    className="w-24 rounded-xl border border-divider/20 bg-content2 px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                    type="number"
                    min={1}
                    aria-label={`Cantidad del producto ${index + 1}`}
                    value={row.quantity}
                    onChange={(e) =>
                      updateRow(index, { quantity: Number(e.target.value) })
                    }
                  />
                  {rows.length > 2 && (
                    <Button
                      isIconOnly
                      className="ml-auto min-h-11 min-w-11"
                      size="sm"
                      variant="light"
                      aria-label="Quitar producto"
                      onPress={() =>
                        setRows((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                    >
                      <Trash2 size={14} />
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <Button
              size="sm"
              variant="flat"
              startContent={<Plus size={14} />}
              onPress={() =>
                setRows((current) => [
                  ...current,
                  { productId: "", quantity: 1 },
                ])
              }
            >
              Agregar producto
            </Button>

            {formError && <p className="text-sm text-danger">{formError}</p>}
            <div className="space-y-2 rounded-xl bg-content2/60 p-3 text-sm">
              <div className="flex justify-between text-default-500">
                <span>Por separado</span>
                <span>{formatCurrency(pricing.separateTotal, currency)}</span>
              </div>
              <div className="flex justify-between text-default-500">
                <span>
                  {pricing.savings < 0 ? "Sobreprecio" : "Ahorro del cliente"}
                </span>
                <span>
                  {formatCurrency(Math.abs(pricing.savings), currency)} (
                  {Math.round(Math.abs(pricing.savingsRatio) * 100)}%)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-default-500">
                  Precio sugerido ({Math.round(COMBO_SUGGESTED_DISCOUNT * 100)}%
                  menos)
                </span>
                <span className="flex items-center gap-2 font-semibold">
                  {formatCurrency(pricing.suggestedPrice, currency)}
                  <Button
                    size="sm"
                    type="button"
                    variant="flat"
                    isDisabled={pricing.suggestedPrice <= 0}
                    onPress={() => setPrice(String(pricing.suggestedPrice))}
                  >
                    Usar
                  </Button>
                </span>
              </div>
              {pricing.hint === "overpriced" && (
                <p className="text-xs text-warning">
                  El combo cuesta más que comprar los productos por separado.
                </p>
              )}
              {pricing.hint === "small-savings" && (
                <p className="text-xs text-warning">
                  El descuento es muy chico: el cliente casi no lo va a notar.
                </p>
              )}
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="flex-1" variant="flat" onPress={closeForm}>
                Cancelar
              </Button>
              <Button
                className="flex-1"
                color="primary"
                isLoading={create.isPending || update.isPending}
                type="submit"
              >
                Guardar
              </Button>
            </div>
          </form>
        </ActionDrawer>
      )}

      <ConfirmModal
        open={toDeactivate !== null}
        title="Desactivar combo"
        message={`¿Desactivar el combo ${toDeactivate?.name ?? ""}? Las ventas anteriores no cambian.`}
        confirmLabel="Desactivar"
        loading={deactivate.isPending}
        onCancel={() => setToDeactivate(null)}
        onConfirm={confirmDeactivate}
      />
    </div>
  );
}
