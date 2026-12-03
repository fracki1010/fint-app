import { PurchasesListSkeleton } from "@shared/components/skeleton/screens";
import { useState, useMemo } from "react";
import { Plus, FileText, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@heroui/button";
import { Chip } from "@heroui/chip";
import { Input } from "@heroui/input";
import { formatCurrency } from "@shared/utils/currency";
import { formatDateShort } from "@shared/utils/date";
import { useIsDesktop } from "@shared/hooks/useIsDesktop";

import { usePaymentOrders } from "../hooks/usePaymentOrders";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Borrador",
  PAID: "Pagado",
  CANCELLED: "Cancelado",
};

const STATUS_CHIP: Record<string, "default" | "success" | "danger"> = {
  DRAFT: "default",
  PAID: "success",
  CANCELLED: "danger",
};

export default function PaymentOrdersPage() {
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const filters = useMemo(
    () => ({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    }),
    [statusFilter, from, to],
  );

  const { paymentOrders: orders, loading } = usePaymentOrders(filters);

  return (
    <div className="space-y-4 p-4 lg:space-y-6 lg:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg lg:text-xl font-bold text-foreground">
            Órdenes de Pago
          </h2>
          <p className="text-xs lg:text-sm text-default-500">
            Agrupa y aplica pagos a proveedores
          </p>
        </div>
        {isDesktop && (
          <Button
            color="primary"
            startContent={<Plus size={16} />}
            onPress={() => navigate("/supplier-payments/new")}
          >
            Nueva Orden
          </Button>
        )}
      </div>

      {/* Filters — toggle on mobile, always visible on desktop */}
      {isDesktop ? (
        <div className="flex flex-wrap gap-3 items-end">
          <div className="w-40">
            <label
              className="text-[10px] font-bold uppercase text-default-500 mb-1 block"
              htmlFor="payment-orders-72"
            >
              Estado
            </label>
            <select
              className="corp-input w-full rounded-xl px-3 py-2 text-sm"
              id="payment-orders-72"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Todos</option>
              <option value="DRAFT">Borrador</option>
              <option value="PAID">Pagado</option>
              <option value="CANCELLED">Cancelado</option>
            </select>
          </div>
          <Input
            className="w-40"
            label="Desde"
            labelPlacement="outside"
            size="sm"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <Input
            className="w-40"
            label="Hasta"
            labelPlacement="outside"
            size="sm"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      ) : (
        <>
          <button
            className="flex items-center gap-2 text-xs font-semibold text-default-500"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Search size={14} />
            {showFilters ? "Ocultar filtros" : "Mostrar filtros"}
          </button>
          {showFilters && (
            <div className="space-y-3">
              <select
                className="corp-input w-full rounded-xl px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">Todos los estados</option>
                <option value="DRAFT">Borrador</option>
                <option value="PAID">Pagado</option>
                <option value="CANCELLED">Cancelado</option>
              </select>
              <div className="flex gap-3">
                <Input
                  label="Desde"
                  labelPlacement="outside"
                  size="sm"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
                <Input
                  label="Hasta"
                  labelPlacement="outside"
                  size="sm"
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* List */}
      {loading ? (
        <PurchasesListSkeleton />
      ) : orders.length === 0 ? (
        <div className="text-center py-12 text-default-500">
          <FileText className="mx-auto mb-3 text-default-300" size={32} />
          <p>No hay órdenes de pago</p>
          <p className="text-xs mt-1">Creá una desde &quot;Nueva Orden&quot;</p>
        </div>
      ) : (
        <div className="space-y-2 lg:space-y-3">
          {orders.map((order) => {
            const supplierName =
              typeof order.supplier === "object" ? order.supplier.name : "—";

            return (
              <button
                key={order._id}
                className="flex w-full items-center justify-between rounded-xl border border-divider/20 bg-content2/30 p-3 lg:p-4 text-left hover:bg-content2/60 active:bg-content2/80 transition-colors"
                onClick={() => navigate(`/supplier-payments/${order._id}`)}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground truncate">
                      {supplierName}
                    </span>
                    <Chip
                      classNames={{ base: "shrink-0" }}
                      color={STATUS_CHIP[order.status]}
                      size="sm"
                      variant="flat"
                    >
                      {STATUS_LABELS[order.status]}
                    </Chip>
                  </div>
                  <p className="mt-1 text-xs text-default-500">
                    {formatDateShort(order.date)} · {order.items.length}{" "}
                    compra(s)
                  </p>
                </div>
                <div className="shrink-0 text-right ml-3">
                  <p className="text-sm font-bold font-mono text-foreground">
                    {formatCurrency(order.total)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Mobile FAB */}
      {!isDesktop && (
        <button
          className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_24px_rgba(217,119,6,0.4)] active:scale-95 transition-transform"
          onClick={() => navigate("/supplier-payments/new")}
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
}
