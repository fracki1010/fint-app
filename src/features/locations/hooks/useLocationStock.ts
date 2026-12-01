import { useQuery } from "@tanstack/react-query";
import api from "@shared/api/axios";

export interface LocationStockRow {
  productId: string;
  name: string;
  unitOfMeasure: string;
  stock: number;
}

export function useLocationStock(locationId: string | null) {
  return useQuery<LocationStockRow[]>({
    queryKey: ["location-stock", locationId],
    queryFn: () => api.get(`/locations/${locationId}/stock`).then((r) => r.data),
    enabled: !!locationId,
  });
}
