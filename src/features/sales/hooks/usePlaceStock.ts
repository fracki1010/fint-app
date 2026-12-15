import { useMemo } from "react";
import {
  useLocations,
  useLocationStock,
} from "@features/locations/hooks/useLocations";
import type { Location, LocationStockRow } from "@features/locations/types";
import type { PlaceStock } from "@features/products/utils/stock";

// The sale's place is "" for the central deposit; the stock lives on the deposit's own id.
export function resolveStockPlaceId(
  salePlaceId: string,
  locations: Location[],
): string | null {
  if (salePlaceId) return salePlaceId;

  return (
    locations.find((l) => l.kind === "deposito" && l.isActive)?._id ?? null
  );
}

export function toPlaceStock(rows: LocationStockRow[]): PlaceStock {
  return new Map(rows.map((row) => [row.productId, row.stock]));
}

// Stock of the place the sale takes from. Undefined while it loads: callers fall back to the company total.
export function usePlaceStock(salePlaceId: string): PlaceStock | undefined {
  const { data: locations = [] } = useLocations();
  const placeId = resolveStockPlaceId(salePlaceId, locations);
  const { data: rows } = useLocationStock(placeId);

  return useMemo(() => (rows ? toPlaceStock(rows) : undefined), [rows]);
}
