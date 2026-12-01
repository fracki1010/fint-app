import type {
  Allocation,
  ClientAccountEntry,
  ClientEntryStatus,
} from "@shared/types";

export interface ClientAccount {
  entries: ClientAccountEntry[];
  balance: number;
}

// --- Payment Allocation Types ---

export interface PaymentAllocationRequest {
  amount: number;
  paymentMethod?: string;
  reference?: string;
  notes?: string;
  allocations?: { entryId: string; amount: number }[];
}

export interface PaymentAllocationResponse {
  success: boolean;
  paymentEntry: ClientAccountEntry;
  allocations: Allocation[];
  affectedCharges: {
    entryId: string;
    amount: number;
    previousRemaining: number;
    newRemaining: number;
    status: ClientEntryStatus;
  }[];
  unallocatedAmount: number;
}

export interface ClientBalanceResponse {
  clientId: string;
  balance: number;
  formattedBalance: string;
}

export interface PendingChargesResponse {
  clientId: string;
  charges: (ClientAccountEntry & {
    remainingAmount: number;
    allocatedAmount: number;
  })[];
  totalPending: number;
}

// ── Aging Types ──────────────────────────────────────────────────────────

export interface AgingBucket {
  bucket: "current" | "1-30" | "31-60" | "61-90" | "90+";
  total: number;
  count: number;
  entries: Array<{
    _id: string;
    date: string;
    dueDate: string;
    amount: number;
    remainingAmount: number;
    daysOverdue: number;
  }>;
}

export interface ClientAgingReport {
  clientId: string;
  clientName: string;
  clientPhone?: string;
  creditLimit?: number;
  totalOutstanding: number;
  buckets: {
    current: number;
    "1-30": number;
    "31-60": number;
    "61-90": number;
    "90+": number;
  };
  entries: AgingBucket[];
  generatedAt: string;
}

export interface AllClientsAgingReport {
  clients: Array<{
    clientId: string;
    clientName: string;
    clientPhone?: string;
    creditLimit?: number;
    totalOutstanding: number;
    buckets: {
      current: number;
      "1-30": number;
      "31-60": number;
      "61-90": number;
      "90+": number;
    };
  }>;
  totals: {
    current: number;
    "1-30": number;
    "31-60": number;
    "61-90": number;
    "90+": number;
    totalOutstanding: number;
  };
  generatedAt: string;
}
