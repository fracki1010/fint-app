import { useAuth } from "@features/auth/hooks/useAuth";
import {
  ProductLocationStock,
  ProductPlaceStock,
  useProductLocationStock,
} from "@features/products/hooks/useProductLocationStock";

interface ProductPlacesStockProps {
  productId: string;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

// Splits a place's stock into whole sellable presentations and loose units.
function describeBags(
  stock: number,
  presentation: ProductLocationStock["presentations"][number] | undefined,
  unit: string,
) {
  if (!presentation || presentation.equivalentQty <= 0) return null;
  const whole = Math.floor(stock / presentation.equivalentQty);
  const loose = round2(stock - whole * presentation.equivalentQty);

  return `${whole} ${presentation.name} completas · ${loose} ${unit} sueltos`;
}

function PlaceDetail({
  place,
  unit,
  total,
  presentation,
}: {
  place: ProductPlaceStock;
  unit: string;
  total: number;
  presentation: ProductLocationStock["presentations"][number] | undefined;
}) {
  const share = total > 0 ? Math.round((place.stock / total) * 100) : 0;
  const bags = describeBags(place.stock, presentation, unit);

  return (
    <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
        {place.name}
      </p>
      <p className="mt-1 text-3xl font-bold text-foreground">
        {round2(place.stock)}{" "}
        <span className="text-base font-semibold text-default-500">{unit}</span>
      </p>
      {bags && <p className="mt-1 text-xs text-default-500">{bags}</p>}
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-content2">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${share}%` }}
        />
      </div>
      <p className="mt-1 text-[10px] text-default-400">{share}% del total</p>
    </div>
  );
}

// Owner only: a sucursal user never sees the other places' stock.
export default function ProductPlacesStock(props: ProductPlacesStockProps) {
  const { user } = useAuth();

  if (user?.role !== "admin") return null;

  return <PlacesStockContent {...props} />;
}

function PlacesStockContent({ productId }: ProductPlacesStockProps) {
  const { data, isLoading, error } = useProductLocationStock(productId);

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
  const deposits = data.places.filter((p) => p.kind === "deposito");
  const sucursales = data.places.filter((p) => p.kind === "sucursal");

  return (
    <section className="stat-card space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-bold text-foreground">Stock por lugar</p>
        <p className="text-xs text-default-400">
          Total {round2(data.tenantStock)} {unit}
        </p>
      </div>

      {deposits.map((place) => (
        <PlaceDetail
          key={place.locationId}
          place={place}
          presentation={presentation}
          total={data.tenantStock}
          unit={unit}
        />
      ))}

      {sucursales.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-default-500">Sucursales</p>
          {sucursales.map((place) => {
            const bags = describeBags(place.stock, presentation, unit);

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
                    {place.stock > 0 ? (bags ?? "") : "Sin stock"}
                  </p>
                </div>
                <p
                  className={`shrink-0 text-sm font-bold tabular-nums ${
                    place.stock > 0 ? "text-foreground" : "text-default-400"
                  }`}
                >
                  {round2(place.stock)} {unit}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
