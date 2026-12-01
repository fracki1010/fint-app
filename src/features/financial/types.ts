// ── Tesorería / Movimientos de Caja ────────────────────────

export type CashMovementType = "income" | "expense";

export const CASH_CATEGORIES = [
  "sueldos",
  "servicios",
  "honorarios",
  "retiro",
  "impuestos",
  "alquiler",
  "fletes",
  "insumos_oficina",
  "varios",
  "deposito",
  "transferencia_entre_cuentas",
] as const;

export type CashCategory = (typeof CASH_CATEGORIES)[number];

export interface CashMovement {
  _id: string;
  date: string;
  type: CashMovementType;
  category: CashCategory;
  amount: number;
  description?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CashMovementResponse {
  movements: CashMovement[];
  total: number;
  incomeTotal: number;
  expenseTotal: number;
  balance: number;
  page: number;
  pages: number;
}

// ── Treasury / Cash Management ───────────────────────────────────────

export interface TreasuryOverview {
  moneyIn: {
    total: number;
    byMethod: Record<string, number>;
    transactionCount: number;
  };
  moneyOut: {
    total: number;
    byMethod: Record<string, number>;
    transactionCount: number;
  };
  netCashFlow: number;
  balances: {
    bankAccounts: Array<{
      _id: string;
      name: string;
      bank: string;
      currentBalance: number;
    }>;
    cashInRegister: number;
    totalBalance: number;
  };
}

export interface CashFlowPoint {
  period: string;
  moneyIn: number;
  moneyOut: number;
  net: number;
}

export interface TreasuryCashFlow {
  series: CashFlowPoint[];
  totals: {
    moneyIn: number;
    moneyOut: number;
    net: number;
  };
}

// ── Cost Centers ──────────────────────────────────────────────────────

export interface CostCenter {
  _id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface CostCenterReportRow {
  _id: string | null;
  name: string;
  revenue: number;
  orderCount: number;
  costs: number;
  purchaseCount: number;
  margin: number;
}

export interface CostCenterReport {
  rows: CostCenterReportRow[];
  totals: {
    revenue: number;
    costs: number;
    margin: number;
  };
  dateRange: { from: string; to: string };
}

// ── IVA Reports (Libro IVA) ──────────────────────────────────────────

export interface IvaReportPeriod {
  period: string;
  netAmount: number;
  tax: number;
  total: number;
  count: number;
}

export interface IvaReportDetail {
  date: string;
  supplier?: { name: string; taxId?: string };
  client?: { name: string; taxId?: string };
  netAmount: number;
  tax: number;
  total: number;
  purchaseId?: string;
  orderId?: string;
}

export interface IvaReport {
  periods: IvaReportPeriod[];
  totals: { netAmount: number; tax: number; total: number };
  details: IvaReportDetail[];
  dateRange: { from: string; to: string };
}
