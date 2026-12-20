import { useQuery } from "@tanstack/react-query";
import type { Combo } from "@shared/types";
import api from "@shared/api/axios";

// Combos are only listed for tenants with the combos complement; the server would refuse the call otherwise.
export function useCombos(enabled: boolean) {
  return useQuery({
    queryKey: ["combos"],
    enabled,
    queryFn: async () => {
      const response = await api.get<Combo[]>("/combos");

      return response.data;
    },
    staleTime: 60_000,
  });
}
