import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Combo } from "@shared/types";
import api from "@shared/api/axios";
import type { ComboPayload } from "@features/combos/utils/comboForm";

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

export function useComboMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["combos"] });

  const create = useMutation({
    mutationFn: async (payload: ComboPayload) =>
      (await api.post<Combo>("/combos", payload)).data,
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: ComboPayload;
    }) => (await api.put<Combo>(`/combos/${id}`, payload)).data,
    onSuccess: invalidate,
  });

  const deactivate = useMutation({
    mutationFn: async (id: string) => api.delete(`/combos/${id}`),
    onSuccess: invalidate,
  });

  return { create, update, deactivate };
}
