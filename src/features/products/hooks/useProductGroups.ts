import { useQuery } from "@tanstack/react-query";
import api from "@shared/api/axios";

export interface ProductGroupTotal {
  group: string;
  products: number;
  totalStock: number;
}

// Totals per product family. Sucursal users get a 403 and nothing is shown.
export function useProductGroups() {
  const { data, isError } = useQuery({
    queryKey: ["product-groups"],
    queryFn: async () => {
      const response = await api.get<{ groups: ProductGroupTotal[] }>(
        "/products/groups",
      );

      return response.data.groups;
    },
    retry: false,
  });

  return { groups: isError ? [] : (data ?? []) };
}
