import { Wallet, AlertTriangle, FileText, Users } from "lucide-react";
import { formatCompactCurrency } from "@shared/utils/currency";

import KpiCard from "./KpiCard";

interface SummaryCardsProps {
  collectedMonth: number;
  lowStockCount: number;
  pendingOrders: number;
  customersWithDebt: number;
  currency: string;
}

export default function SummaryCards({
  collectedMonth,
  lowStockCount,
  pendingOrders,
  customersWithDebt,
  currency,
}: SummaryCardsProps) {
  return (
    <section className="lg:col-span-12">
      <h2 className="mb-3 section-kicker">Indicadores</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          color="primary"
          icon={<Wallet size={14} />}
          label="Cobrado"
          sub="Ingreso efectivo del mes actual."
          value={formatCompactCurrency(collectedMonth, currency)}
        />
        <KpiCard
          color="danger"
          icon={<AlertTriangle size={14} />}
          label="Stock Bajo"
          sub="Productos bajo el minimo operativo."
          value={lowStockCount.toString().padStart(2, "0")}
        />
        <KpiCard
          color="warning"
          icon={<FileText size={14} />}
          label="Pendientes"
          sub="Ordenes abiertas en el circuito."
          value={pendingOrders.toString().padStart(2, "0")}
        />
        <KpiCard
          color="warning"
          icon={<Users size={14} />}
          label="Con Deuda"
          sub="Clientes con saldo pendiente."
          value={customersWithDebt.toString().padStart(2, "0")}
        />
      </div>
    </section>
  );
}
