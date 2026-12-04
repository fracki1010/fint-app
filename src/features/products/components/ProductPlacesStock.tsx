import { useState } from "react";
import { useAuth } from "@features/auth/hooks/useAuth";
import {
  ProductLocationStock,
  ProductPlaceStock,
  useProductLocationStock,
} from "@features/products/hooks/useProductLocationStock";

interface ProductPlacesStockProps {
  productId: string;
}

type Presentation = ProductLocationStock["presentations"][number];

// A unit the owner can read the stock in: the base unit (equivalentQty 1) or a presentation.
interface DisplayUnit {
  key: string;
  label: string;
  equivalentQty: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

const formatQty = (value: number) =>
  round2(value).toLocaleString("es-AR", { maximumFractionDigits: 2 });

// Whole presentations plus loose base units, e.g. "0 BOLSA 20 kg completas · 10 kg sueltos".
function describeWhole(
  stock: number,
  presentation: Presentation,
  unit: string,
) {
  if (presentation.equivalentQty <= 0) return null;
  const whole = Math.floor(stock / presentation.equivalentQty);
  const loose = round2(stock - whole * presentation.equivalentQty);

  return `${whole} ${presentation.name} completas · ${formatQty(loose)} ${unit} sueltos`;
}

// The stock in the picked unit, with the base-unit breakdown as detail.
function placeView(
  place: ProductPlaceStock,
  unit: string,
  display: DisplayUnit,
  presentation: Presentation | undefined,
) {
  const shown = place.stock / display.equivalentQty;
  const detail =
    display.key === "base"
      ? presentation
        ? describeWhole(place.stock, presentation, unit)
        : null
      : `${formatQty(place.stock)} ${unit}`;

  return { shown, detail };
}

function UnitPicker({
  units,
  selected,
  onSelect,
}: {
  units: DisplayUnit[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {units.map((unit) => (
        <button
          key={unit.key}
          aria-pressed={selected === unit.key}
          className={`min-h-9 rounded-xl px-3 text-xs font-semibold transition ${
            selected === unit.key
              ? "bg-primary text-primary-foreground shadow-md"
              : "bg-content2/60 text-default-500 hover:bg-content2 hover:text-foreground"
          }`}
          type="button"
          onClick={() => onSelect(unit.key)}
        >
          {unit.label}
        </button>
      ))}
    </div>
  );
}

// Owner only: a sucursal user never sees the other places' stock.
export default function ProductPlacesStock(props: ProductPlacesStockProps) {
  const { user } = useAuth();

  if (user?.role !== "admin") return null;

  return <PlacesStockContent {...props} />;
}

// Per-viewer convenience: the unit picked for this product stays on this device.
const storageKey = (productId: string) => `fint.stockUnit.${productId}`;

function readStoredUnit(productId: string): string | null {
  try {
    return window.localStorage.getItem(storageKey(productId));
  } catch {
    return null;
  }
}

function PlacesStockContent({ productId }: ProductPlacesStockProps) {
  const { data, isLoading, error } = useProductLocationStock(productId);
  const [selected, setSelected] = useState<string | null>(() =>
    readStoredUnit(productId),
  );

  const handleSelect = (key: string) => {
    setSelected(key);
    try {
      window.localStorage.setItem(storageKey(productId), key);
    } catch {
      // Storage can be blocked; the choice still works for this visit.
    }
  };

  if (isLoading) {
    return (
      <div className="stat-card">
        <p className="text-xs text-default-400">Cargando stock por lugar…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="stat-card">
        <p className="text-xs text-danger">
          No se pudo cargar el stock por lugar.
        </p>
      </div>
    );
  }

  const unit = data.unitOfMeasure || "unidad";
  const presentation = data.presentations[0];
  const units: DisplayUnit[] = [
    { key: "base", label: unit, equivalentQty: 1 },
    ...data.presentations.map((pr) => ({
      key: pr._id,
      label: pr.name,
      equivalentQty: pr.equivalentQty,
    })),
  ];
  // Default: the presentation the product is sold in, when there is one.
  const selectedKey = selected ?? (presentation ? presentation._id : "base");
  const display = units.find((u) => u.key === selectedKey) ?? units[0];

  const deposits = data.places.filter((p) => p.kind === "deposito");
  const sucursales = data.places.filter((p) => p.kind === "sucursal");
  const share = (stock: number) =>
    data.tenantStock > 0 ? Math.round((stock / data.tenantStock) * 100) : 0;

  return (
    <section className="stat-card space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-bold text-foreground">Stock por lugar</p>
        <p className="text-xs text-default-400">
          Total {formatQty(data.tenantStock)} {unit}
        </p>
      </div>

      <UnitPicker
        selected={display.key}
        units={units}
        onSelect={handleSelect}
      />

      {deposits.map((place) => {
        const view = placeView(place, unit, display, presentation);

        return (
          <div
            key={place.locationId}
            className="rounded-2xl border border-primary/30 bg-primary/5 p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              {place.name}
            </p>
            <p className="mt-1 text-3xl font-bold text-foreground">
              {formatQty(view.shown)}{" "}
              <span className="text-base font-semibold text-default-500">
                {display.label}
              </span>
            </p>
            {view.detail && (
              <p className="mt-1 text-xs text-default-500">{view.detail}</p>
            )}
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-content2">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${share(place.stock)}%` }}
              />
            </div>
            <p className="mt-1 text-[10px] text-default-400">
              {share(place.stock)}% del total
            </p>
          </div>
        );
      })}

      {sucursales.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-default-500">Sucursales</p>
          {sucursales.map((place) => {
            const view = placeView(place, unit, display, presentation);
            const hasStock = place.stock > 0;

            return (
              <div
                key={place.locationId}
                className="flex items-center justify-between gap-3 rounded-xl bg-content2/40 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {place.name}
                  </p>
                  <p className="text-[11px] text-default-500">
                    {hasStock ? (view.detail ?? "") : "Sin stock"}
                  </p>
                </div>
                <p
                  className={`shrink-0 text-sm font-bold tabular-nums ${
                    hasStock ? "text-foreground" : "text-default-400"
                  }`}
                >
                  {formatQty(view.shown)} {display.label}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
