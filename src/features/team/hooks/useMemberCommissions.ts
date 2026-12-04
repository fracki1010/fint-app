import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@shared/api/axios";

export interface MemberCommissionSummary {
  salesCount: number;
  totalSold: number;
  totalCommission: number;
  totalPaid: number;
  balance: number;
}

export interface CommissionPaymentRow {
  _id: string;
  amount: number;
  note: string;
  paidAt: string;
  createdAt?: string;
}

export interface MemberCommissionProfile {
  member: {
    _id: string;
    fullName: string;
    email: string;
    role: string;
    isActive: boolean;
    commissionPercent: number;
    location: { _id: string; name: string } | null;
  };
  summary: MemberCommissionSummary;
  payments: CommissionPaymentRow[];
}

export function useMemberCommissions(memberId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ["team", memberId, "commissions"];

  const query = useQuery({
    queryKey,
    enabled: !!memberId,
    queryFn: async () => {
      const response = await api.get<MemberCommissionProfile>(
        `/team/${memberId}/commissions`,
      );

      return response.data;
    },
  });

  const paymentMutation = useMutation({
    mutationFn: async (payload: { amount: number; note?: string }) => {
      const response = await api.post<CommissionPaymentRow>(
        `/team/${memberId}/commission-payments`,
        payload,
      );

      return response.data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    profile: query.data,
    loading: query.isLoading,
    error: query.error,
    registerPayment: paymentMutation.mutateAsync,
    isRegistering: paymentMutation.isPending,
  };
}
