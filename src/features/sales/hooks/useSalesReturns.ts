import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@shared/api/axios";

export interface SalesReturnItem {
  product: string;
  productId: string;
  presentationId?: string | null;
  quantity: number;
  price: number;
  unitCostAtSale?: number;
}

export interface SalesReturn {
  _id: string;
  order: string;
  items: SalesReturnItem[];
  totalAmount: number;
  creditAmount: number;
  refundAmount: number;
  refundMethod: string;
  notes?: string;
  createdAt: string;
}

export interface CreateSalesReturnPayload {
  items: { productId: string; quantity: number }[];
  refundMethod?: string;
  notes?: string;
}

export function useSalesReturns(orderId: string, enabled = true) {
  const { data, isLoading } = useQuery({
    queryKey: ["sales-returns", orderId],
    queryFn: async () => {
      const response = await api.get<SalesReturn[]>(
        `/orders/${orderId}/returns`,
      );

      return response.data;
    },
    enabled: enabled && Boolean(orderId),
  });

  return { returns: data ?? [], loading: isLoading };
}

export function useCreateSalesReturn(orderId: string) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (payload: CreateSalesReturnPayload) => {
      // A new key per submit: a retried request replays the same return instead of creating another one.
      const response = await api.post<SalesReturn>(
        `/orders/${orderId}/returns`,
        payload,
        {
          headers: { "Idempotency-Key": crypto.randomUUID() },
        },
      );

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-returns", orderId] });
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["orders-infinite"] });
    },
  });

  return { createReturn: mutation.mutateAsync, isCreating: mutation.isPending };
}
