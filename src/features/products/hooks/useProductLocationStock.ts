import { useQuery } from "@tanstack/react-query";
import api from "@shared/api/axios";

export interface ProductPlaceStock {
  locationId: string;
  name: string;
  kind: "deposito" | "sucursal";
  stock: number;
}

export interface ProductLocationStock {
  unitOfMeasure: string;
  tenantStock: number;
  presentations: { _id: string; name: string; equivalentQty: number }[];
  places: ProductPlaceStock[];
}

// Owner-only: one product's stock in every place. Keyed under "products" so product mutations refresh it.
export function useProductLocationStock(productId: string) {
  return useQuery({
    queryKey: ["products", productId, "locations"],
    enabled: Boolean(productId),
    queryFn: async () =>
      (await api.get<ProductLocationStock>(`/products/${productId}/locations`))
        .data,
    staleTime: 30_000,
  });
}
