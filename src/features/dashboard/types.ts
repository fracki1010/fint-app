export interface ReceivablesSummary {
  summary: {
    totalReceivables: number;
    totalEntries: number;
    overdueAmount: number;
    currentAmount: number;
  };
  agingSummary: {
    current: number;
    "1-30": number;
    "31-60": number;
    "61-90": number;
    "90+": number;
    totalOutstanding: number;
  };
  topOverdueClients: Array<{
    clientId: string;
    clientName: string;
    clientPhone: string;
    overdueAmount: number;
    overdueCount: number;
    oldestDueDate: string;
    daysOverdue: number;
  }>;
  creditAlerts: Array<{
    clientId: string;
    clientName: string;
    creditLimit: number;
    currentBalance: number;
    utilizationPercentage: number;
    status: "near_limit" | "over_limit";
  }>;
  generatedAt: string;
}
