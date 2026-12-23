import { Skeleton } from "@shared/components/skeleton/primitives";
import { DashboardSkeleton } from "@shared/components/skeleton/screens";
import React, { useMemo, useState } from "react";
import {
  ShoppingCart,
  UserPlus,
  PackagePlus,
  TrendingUp,
  ArrowUpRight,
  Boxes,
  ReceiptText,
  PackageCheck,
  ChartNoAxesCombined,
  ArrowUp,
  ArrowDown,
  Minus,
  ScanBarcode,
  Package,
  CreditCard,
  ShoppingBag,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  useDashboard,
  useDashboardOptionalKpis,
  useDailySales,
  useReceivables,
} from "@features/dashboard/hooks/useDashboard";
import { useSettings } from "@features/settings/hooks/useSettings";
import { usePlanFeatures } from "@shared/hooks/usePlanFeatures";
import { formatCompactCurrency } from "@shared/utils/currency";
import { BarChart } from "@shared/components/Charts";
import SummaryCards from "@features/dashboard/components/SummaryCards";
import ChartsSection from "@features/dashboard/components/ChartsSection";
import RecentActivity from "@features/dashboard/components/RecentActivity";
import ReceivablesSummaryCard from "@features/dashboard/components/ReceivablesSummaryCard";

export default function DashboardPage() {
  const [optionalRangeDays, setOptionalRangeDays] = useState(30);
  const { dashboard, loading, error } = useDashboard();
  const { optionalKpis, loading: optionalLoading } =
    useDashboardOptionalKpis(optionalRangeDays);
  const { sales: dailySales, loading: dailyLoading } = useDailySales(7);
  const { receivables, loading: receivablesLoading } = useReceivables();
  const { settings } = useSettings();
  const { hasFeature } = usePlanFeatures();
  const hasPurchases = hasFeature("supplier_account");
  const currency = settings?.currency || "USD";

  const activityFeed = useMemo(() => {
    if (!dashboard) return [];

    const orders = dashboard.recentOrders.map((order) => ({
      id: `order-${order._id}`,
      title: order.orderNumber || `Pedido #${order._id.slice(-6)}`,
      subtitle: `${order.clientName} · ${order.deliveryStatus}`,
      amount: formatCompactCurrency(order.totalAmount, currency),
      createdAt: order.createdAt,
      icon: ReceiptText,
      tone: "primary" as const,
    }));

    const movements = dashboard.recentMovements.map((movement) => ({
      id: `movement-${movement._id}`,
      title: `${movement.type} · ${movement.productName}`,
      subtitle: movement.reason || movement.type,
      amount: `${movement.quantity} un.`,
      createdAt: movement.createdAt,
      icon: PackageCheck,
      tone:
        movement.type === "ENTRADA"
          ? ("success" as const)
          : movement.type === "MERMA"
            ? ("danger" as const)
            : ("default" as const),
    }));

    return [...orders, ...movements]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 8);
  }, [currency, dashboard]);

  const quickActions = [
    {
      label: "Nueva Venta",
      caption: "Registrar pedido",
      icon: ShoppingCart,
      to: "/new-operation",
      primary: true,
    },
    {
      label: "Venta Rápida",
      caption: "Escanear productos",
      icon: ScanBarcode,
      to: "/quick-sale",
      primary: false,
    },
    {
      label: "Cliente",
      caption: "Alta comercial",
      icon: UserPlus,
      to: "/clients",
      primary: false,
    },
    {
      label: "Producto",
      caption: "Gestionar catalogo",
      icon: PackagePlus,
      to: "/products",
      primary: false,
    },
    {
      label: "Finanzas",
      caption: "Panel financiero",
      icon: ChartNoAxesCombined,
      to: "/financial/dashboard",
      primary: false,
    },
    {
      label: "Ajustes",
      caption: "Reglas del negocio",
      icon: ArrowUpRight,
      to: "/settings",
      primary: false,
    },
  ];

  const peakHour = useMemo(() => {
    if (!optionalKpis?.salesByHour?.length) return null;

    return [...optionalKpis.salesByHour].sort(
      (a, b) => b.revenue - a.revenue,
    )[0];
  }, [optionalKpis]);

  const peakWeekday = useMemo(() => {
    if (!optionalKpis?.salesByWeekday?.length) return null;

    return optionalKpis.salesByWeekday[0];
  }, [optionalKpis]);

  const downloadFile = (content: BlobPart, fileName: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!optionalKpis) return;

    const lines: string[] = [];

    lines.push(
      `Rango,${optionalKpis.meta.startDate},${optionalKpis.meta.endDate}`,
    );
    lines.push("");
    lines.push("Categoria,Revenue,SharePct");
    optionalKpis.salesByCategory.forEach((row) => {
      lines.push(`${row.category},${row.revenue},${row.sharePct}`);
    });
    lines.push("");
    lines.push("Producto,MargenBruto,GananciaBruta,Revenue,Cantidad");
    optionalKpis.topProductsByMargin.forEach((row) => {
      lines.push(
        `${row.productName},${row.grossMarginPct},${row.grossProfit},${row.revenue},${row.quantitySold}`,
      );
    });
    lines.push("");
    lines.push("Cliente,Revenue,Ordenes");
    optionalKpis.topClients.forEach((row) => {
      lines.push(`${row.clientName},${row.revenue},${row.orders}`);
    });

    const safeStart = optionalKpis.meta.startDate.replace(/-/g, "");
    const safeEnd = optionalKpis.meta.endDate.replace(/-/g, "");

    downloadFile(
      lines.join("\n"),
      `optional-kpis-${safeStart}-${safeEnd}.csv`,
      "text/csv;charset=utf-8;",
    );
  };

  const handleExportPdf = async () => {
    if (!optionalKpis) return;

    const jsPDF = (await import("jspdf")).default;
    const doc = new jsPDF();
    let y = 16;

    doc.setFontSize(14);
    doc.text("Fint - Metricas Opcionales", 14, y);
    y += 8;
    doc.setFontSize(10);
    doc.text(
      `Rango: ${optionalKpis.meta.startDate} a ${optionalKpis.meta.endDate}`,
      14,
      y,
    );
    y += 10;

    doc.setFontSize(11);
    doc.text(
      `Rotacion inventario: ${optionalKpis.inventoryRotation.ratio.toFixed(3)}x (${optionalKpis.inventoryRotation.method})`,
      14,
      y,
    );
    y += 8;

    doc.text("Top productos por margen:", 14, y);
    y += 6;
    optionalKpis.topProductsByMargin.slice(0, 6).forEach((row, idx) => {
      doc.text(
        `${idx + 1}. ${row.productName} - Margen ${row.grossMarginPct.toFixed(1)}% - Ganancia ${row.grossProfit.toFixed(2)}`,
        14,
        y,
      );
      y += 6;
    });

    y += 4;
    doc.text("Top clientes:", 14, y);
    y += 6;
    optionalKpis.topClients.slice(0, 6).forEach((row, idx) => {
      doc.text(
        `${idx + 1}. ${row.clientName} - ${row.orders} ventas - ${row.revenue.toFixed(2)}`,
        14,
        y,
      );
      y += 6;
    });

    const safeStart = optionalKpis.meta.startDate.replace(/-/g, "");
    const safeEnd = optionalKpis.meta.endDate.replace(/-/g, "");

    doc.save(`optional-kpis-${safeStart}-${safeEnd}.pdf`);
  };

  if (loading && !dashboard) {
    return <DashboardSkeleton />;
  }

  if (!dashboard) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6">
        <div className="app-panel w-full max-w-md rounded-[28px] p-6 text-center">
          <p className="text-base font-semibold text-foreground">
            No pudimos cargar el panel ejecutivo
          </p>
          <p className="mt-2 text-sm text-default-500">
            {error || "El dashboard no devolvio datos."}
          </p>
        </div>
      </div>
    );
  }

  const growthPct = dashboard.universalKpis.growth.salesMonthVsPreviousMonthPct;
  const growthIcon =
    growthPct > 0 ? ArrowUp : growthPct < 0 ? ArrowDown : Minus;
  const growthColor =
    growthPct > 0
      ? "text-success"
      : growthPct < 0
        ? "text-danger"
        : "text-default-400";

  return (
    <div className="relative flex w-full min-w-0 flex-col overflow-x-hidden bg-background font-sans">
      {/* ── Hero: Revenue + KPIs ───────────────────────────────────────── */}
      <div className="financial-card-accent mx-4 mt-4 max-w-full rounded-[28px] p-5 lg:mx-6 lg:mt-6 lg:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p
              className="section-kicker"
              style={{ color: "rgb(255 255 255 / 0.65)" }}
            >
              Resumen Comercial
            </p>
            <h1 className="mt-2 text-[clamp(1.8rem,4.5vw,2.6rem)] font-bold tracking-[-0.04em] text-white leading-[1.1]">
              {formatCompactCurrency(dashboard.sales.monthSales, currency)}
            </h1>
            <p className="mt-2 text-sm text-white/70">
              {dashboard.sales.totalOrdersMonth} ventas · ticket prom.{" "}
              {formatCompactCurrency(dashboard.sales.averageTicket, currency)}
            </p>
          </div>
          <div className="hidden shrink-0 lg:flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white">
              <TrendingUp size={14} />
              Monitoreo activo
            </div>
            <div
              className={`flex items-center gap-1 text-sm font-semibold ${growthColor}`}
            >
              {React.createElement(growthIcon, { size: 15 })}
              {growthPct >= 0 ? "+" : ""}
              {growthPct.toFixed(1)}%
              <span className="text-white/50 font-normal text-xs ml-0.5">
                vs mes ant.
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto overscroll-x-contain no-scrollbar">
          <div className="flex min-w-[140px] snap-start flex-col rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 px-4 py-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
              Cobrado
            </span>
            <span className="mt-1.5 text-lg font-bold tracking-tight text-white">
              {formatCompactCurrency(dashboard.sales.collectedMonth, currency)}
            </span>
          </div>
          <div className="flex min-w-[140px] snap-start flex-col rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 px-4 py-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
              Stock Bajo
            </span>
            <span
              className={`mt-1.5 text-lg font-bold tracking-tight ${dashboard.inventory.lowStockCount > 0 ? "text-danger" : "text-white"}`}
            >
              {dashboard.inventory.lowStockCount}
            </span>
          </div>
          <div className="flex min-w-[140px] snap-start flex-col rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 px-4 py-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
              Pendientes
            </span>
            <span className="mt-1.5 text-lg font-bold tracking-tight text-white">
              {dashboard.operations.pendingOrders}
            </span>
          </div>
          <div className="flex min-w-[140px] snap-start flex-col rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 px-4 py-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
              Con Deuda
            </span>
            <span className="mt-1.5 text-lg font-bold tracking-tight text-white">
              {dashboard.customers.customersWithDebt}
            </span>
          </div>
          <div className="hidden min-w-[140px] flex-col rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 px-4 py-3 lg:flex">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">
              Margen Bruto
            </span>
            <span className="mt-1.5 text-lg font-bold tracking-tight text-white">
              {dashboard.universalKpis.grossMarginPct.month.toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="mt-4 h-28 w-full lg:h-32">
          {dailyLoading ? (
            <Skeleton className="h-full w-full rounded-xl" />
          ) : dailySales.length > 0 ? (
            <BarChart
              light
              color="#ffffff"
              data={dailySales.map((d) => ({
                label: new Date(d.date).toLocaleDateString("es-AR", {
                  day: "numeric",
                }),
                value: d.revenue,
              }))}
              formatValue={(v) => formatCompactCurrency(v, currency)}
              height={112}
            />
          ) : (
            <svg
              className="h-full w-full fill-none stroke-white/25"
              preserveAspectRatio="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="3"
              viewBox="0 0 400 120"
            >
              <path d="M0 94C18 92 26 48 50 46C76 43 83 77 104 76C125 75 135 56 158 56C182 56 194 90 217 92C248 94 255 30 282 26C306 23 319 61 341 67C364 73 380 48 400 40" />
            </svg>
          )}
        </div>
      </div>

      <div className="space-y-5 px-4 py-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-5 lg:space-y-0 lg:px-6 lg:py-6">
        {/* ── Quick Actions ─────────────────────────────────────────────── */}
        <section className="lg:col-span-12">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="section-kicker">Acciones Rapidas</h2>
            <Skeleton className="h-4 w-4 rounded-md" />
          </div>
          <div className="grid grid-cols-3 gap-2 lg:grid-cols-5 lg:gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.to}
                  className={`app-panel rounded-2xl p-4 transition-[color,background-color,border-color,box-shadow,opacity,transform] hover:-translate-y-0.5 active:scale-[0.98] lg:rounded-[22px] lg:p-5 ${
                    action.primary
                      ? "financial-card-accent !border-0 col-span-1 lg:col-span-1"
                      : ""
                  }`}
                  to={action.to}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl lg:h-11 lg:w-11 ${
                      action.primary
                        ? "bg-white/15 text-white rounded-2xl"
                        : "bg-primary/12 text-primary rounded-xl"
                    }`}
                  >
                    <Icon size={action.primary ? 20 : 18} />
                  </div>
                  <div className="mt-3">
                    <p
                      className={`text-sm font-semibold leading-tight ${action.primary ? "text-white" : "text-foreground"}`}
                    >
                      {action.label}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] leading-tight ${action.primary ? "text-white/65" : "text-default-500"}`}
                    >
                      {action.caption}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ── Indicadores: detailed KPI cards ──────────────────────────── */}
        <SummaryCards
          collectedMonth={dashboard.sales.collectedMonth}
          currency={currency}
          customersWithDebt={dashboard.customers.customersWithDebt}
          lowStockCount={dashboard.inventory.lowStockCount}
          pendingOrders={dashboard.operations.pendingOrders}
        />

        {/* ── Operacion + Top Products + Alertas ───────────────────────── */}
        <section className="grid gap-4 lg:col-span-12 lg:grid-cols-2">
          <div className="app-panel rounded-[28px] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-kicker">Operacion</h2>
              <Boxes className="text-primary" size={18} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="min-w-0 rounded-2xl bg-content2/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Confirmadas
                </p>
                <p className="mt-3 truncate text-[clamp(1.25rem,4.8vw,1.5rem)] font-semibold text-foreground">
                  {dashboard.operations.confirmedOrders}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-content2/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Pagadas
                </p>
                <p className="mt-3 truncate text-[clamp(1.25rem,4.8vw,1.5rem)] font-semibold text-foreground">
                  {dashboard.operations.paidOrders}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl bg-content2/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Entregadas
                </p>
                <p className="mt-3 truncate text-[clamp(1.25rem,4.8vw,1.5rem)] font-semibold text-foreground">
                  {dashboard.operations.deliveredOrders}
                </p>
              </div>
            </div>
          </div>

          <div className="app-panel rounded-[28px] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-kicker">Top Productos</h2>
              <Link
                className="text-xs font-semibold text-primary"
                to="/products"
              >
                Ver catalogo
              </Link>
            </div>
            <div className="space-y-2">
              {dashboard.topProducts.length > 0 ? (
                dashboard.topProducts.map((product, index) => (
                  <div
                    key={`${product.productId || product.name}-${index}`}
                    className="flex items-center justify-between rounded-xl bg-content2/55 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-xs text-default-500">
                        {product.sku || "Sin SKU"} · {product.quantitySold} un.
                      </p>
                    </div>
                    <p className="ml-3 shrink-0 text-sm font-semibold text-foreground">
                      {formatCompactCurrency(product.revenue, currency)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-default-500">
                  Aun no hay suficiente historial para destacar productos.
                </p>
              )}
            </div>
          </div>

          <div className="app-panel rounded-[28px] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-kicker">Alertas de Inventario</h2>
              <Link
                className="text-xs font-semibold text-primary"
                to="/movements"
              >
                Ver movimientos
              </Link>
            </div>
            <div className="space-y-2">
              {dashboard.inventory.lowStockProducts.length > 0 ? (
                dashboard.inventory.lowStockProducts.map((product) => (
                  <div
                    key={product._id}
                    className="flex items-center justify-between rounded-xl bg-content2/55 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-xs text-default-500">
                        minimo {product.minStock}{" "}
                        {product.unitOfMeasure || "unid."}
                      </p>
                    </div>
                    <p className="ml-3 shrink-0 text-sm font-bold text-danger">
                      {product.stock} {product.unitOfMeasure || "unid."}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-default-500">
                  No hay alertas de stock bajo en este momento.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ── Purchasing Widgets ─────────────────────────────────────────── */}
        <section className="grid gap-5 lg:col-span-12 lg:grid-cols-2">
          {/* Cuentas por Cobrar - NEW */}
          <ReceivablesSummaryCard
            currency={currency}
            data={receivables}
            loading={receivablesLoading}
          />

          {/* Insumos con stock bajo */}
          <div className="app-panel rounded-[28px] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-kicker">Insumos con Stock Bajo</h2>
              <Link
                className="text-xs font-semibold text-primary"
                to="/products"
              >
                Ver productos
              </Link>
            </div>
            <div className="space-y-2">
              {dashboard.purchasing.lowStockSupplies.length > 0 ? (
                dashboard.purchasing.lowStockSupplies.map((supply) => (
                  <div
                    key={supply._id}
                    className="flex items-center justify-between rounded-xl bg-content2/55 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {supply.name}
                      </p>
                      <p className="mt-0.5 text-xs text-default-500">
                        minimo {supply.minStock} {supply.unit || "unid."}
                      </p>
                    </div>
                    <p className="ml-3 shrink-0 text-sm font-bold text-danger">
                      {supply.currentStock} {supply.unit || "unid."}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-default-500">
                  No hay insumos con stock bajo.
                </p>
              )}
            </div>
          </div>

          {hasPurchases && (
            <>
              {/* Cuentas por pagar */}
              <div className="app-panel rounded-[28px] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="section-kicker">Cuentas por Pagar</h2>
                  <Link
                    className="text-xs font-semibold text-primary"
                    to="/supplier-account"
                  >
                    Ver proveedores
                  </Link>
                </div>
                <div className="flex flex-col items-center justify-center py-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10">
                    <CreditCard className="text-danger" size={28} />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-foreground">
                    {formatCompactCurrency(
                      dashboard.purchasing.totalPayables,
                      currency,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-default-500">
                    {dashboard.purchasing.totalPayables > 0
                      ? "Saldo deudor con proveedores"
                      : "Sin deudas pendientes"}
                  </p>
                </div>
              </div>

              {/* Ultima compra recibida */}
              <div className="app-panel rounded-[28px] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="section-kicker">Ultima Compra Recibida</h2>
                  <Link
                    className="text-xs font-semibold text-primary"
                    to="/purchases"
                  >
                    Ver compras
                  </Link>
                </div>
                {dashboard.purchasing.lastReceivedPurchase ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                        <ShoppingBag className="text-primary" size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {dashboard.purchasing.lastReceivedPurchase
                            .supplierName || "Proveedor"}
                        </p>
                        <p className="text-xs text-default-500">
                          {dashboard.purchasing.lastReceivedPurchase
                            .itemCount ?? 0}{" "}
                          items
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-content2/55 px-4 py-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-default-500">Total</span>
                        <span className="text-sm font-bold text-foreground">
                          {formatCompactCurrency(
                            dashboard.purchasing.lastReceivedPurchase.total ??
                              0,
                            currency,
                          )}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-xs text-default-500">
                          Recibida
                        </span>
                        <span className="text-xs text-default-400">
                          {dashboard.purchasing.lastReceivedPurchase.receivedAt
                            ? new Date(
                                dashboard.purchasing.lastReceivedPurchase.receivedAt,
                              ).toLocaleDateString("es-AR")
                            : "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-default-500">
                    <Package className="mb-2 opacity-40" size={32} />
                    <p className="text-sm">No hay compras recibidas aun</p>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* ── Metricas Opcionales ──────────────────────────────────────── */}
        <section className="app-panel rounded-[28px] p-5 lg:col-span-12">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="section-kicker">Metricas Opcionales por Rubro</h2>
            <div className="flex flex-wrap items-center gap-2">
              {[30, 90, 180].map((days) => (
                <button
                  key={`range-${days}`}
                  className={`min-h-11 rounded-lg px-3 py-1 text-xs font-semibold transition lg:min-h-0 ${
                    optionalRangeDays === days
                      ? "bg-primary text-primary-foreground"
                      : "bg-content2/70 text-default-600 hover:bg-content2"
                  }`}
                  type="button"
                  onClick={() => setOptionalRangeDays(days)}
                >
                  {days}d
                </button>
              ))}
              <button
                className="min-h-11 rounded-lg bg-content2/70 px-3 py-1 text-xs font-semibold text-default-600 hover:bg-content2 lg:min-h-0"
                type="button"
                onClick={handleExportCsv}
              >
                Exportar CSV
              </button>
              <button
                className="min-h-11 rounded-lg bg-content2/70 px-3 py-1 text-xs font-semibold text-default-600 hover:bg-content2 lg:min-h-0"
                type="button"
                onClick={handleExportPdf}
              >
                Exportar PDF
              </button>
              {optionalLoading && <Skeleton className="h-4 w-4 rounded-md" />}
            </div>
          </div>

          {!optionalKpis ? (
            <p className="text-sm text-default-500">
              No hay datos suficientes para analisis opcional.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl bg-content2/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Rotación de inventario (estimada)
                </p>
                <p className="mt-2 text-xl font-semibold text-foreground">
                  {optionalKpis.inventoryRotation.ratio.toFixed(3)}x
                </p>
                <p className="mt-1 text-xs text-default-500">
                  Costo de ventas:{" "}
                  {formatCompactCurrency(
                    optionalKpis.inventoryRotation.cogs,
                    currency,
                  )}
                </p>
                <p className="mt-1 text-xs text-default-500">
                  Base stock:{" "}
                  {formatCompactCurrency(
                    optionalKpis.inventoryRotation.averageStockValue,
                    currency,
                  )}{" "}
                  · {optionalKpis.inventoryRotation.snapshotCount} {optionalKpis.inventoryRotation.snapshotCount === 1 ? "snapshot" : "snapshots"}
                </p>
              </div>

              <div className="rounded-2xl bg-content2/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Franja y Dia Pico
                </p>
                <p className="mt-2 text-sm font-semibold text-foreground">
                  Hora: {peakHour ? `${peakHour.hour}:00` : "Sin datos"}
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  Dia: {peakWeekday?.weekday || "Sin datos"}
                </p>
              </div>

              <div className="rounded-2xl bg-content2/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Categoria Lider
                </p>
                <p className="mt-2 text-sm font-semibold text-foreground">
                  {optionalKpis.salesByCategory[0]?.category || "Sin datos"}
                </p>
                <p className="mt-1 text-xs text-default-500">
                  {optionalKpis.salesByCategory[0]
                    ? `${optionalKpis.salesByCategory[0].sharePct.toFixed(1)}% del total`
                    : "Sin participacion aun"}
                </p>
              </div>

              <div className="rounded-2xl bg-content2/55 p-4 lg:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Top Productos por Margen
                </p>
                <div className="mt-3 space-y-2">
                  {optionalKpis.topProductsByMargin
                    .slice(0, 3)
                    .map((product) => (
                      <div
                        key={`margin-${product.productName}-${product.sku || "no-sku"}`}
                        className="flex items-center justify-between rounded-xl bg-background/60 px-3 py-2"
                      >
                        <p className="text-sm font-medium text-foreground">
                          {product.productName}
                        </p>
                        <p className="text-xs font-semibold text-primary">
                          {formatCompactCurrency(product.grossProfit, currency)}
                        </p>
                      </div>
                    ))}
                </div>
              </div>

              <div className="rounded-2xl bg-content2/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                  Top Clientes
                </p>
                <div className="mt-3 space-y-2">
                  {optionalKpis.topClients.slice(0, 3).map((client) => (
                    <div
                      key={`client-${client.clientId || client.clientName}`}
                      className="rounded-xl bg-background/60 px-3 py-2"
                    >
                      <p className="text-sm font-medium text-foreground">
                        {client.clientName}
                      </p>
                      <p className="mt-0.5 text-xs text-default-500">
                        {formatCompactCurrency(client.revenue, currency)} ·{" "}
                        {client.orders} ventas
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── Charts: Weekday + Hour + Category ──────────────────────────── */}
        {optionalKpis && (
          <ChartsSection
            currency={currency}
            salesByCategory={optionalKpis.salesByCategory}
            salesByHour={optionalKpis.salesByHour}
            salesByWeekday={optionalKpis.salesByWeekday}
          />
        )}

        {/* ── Activity Feed + Universal KPIs ──────────────────────────── */}
        <RecentActivity entries={activityFeed} />

        <section className="app-panel rounded-[28px] p-5 lg:col-span-5 lg:self-start">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="section-kicker">KPI Universales</p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-foreground">
                Rentabilidad y clientes en una sola lectura
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-default-500">
                Indicadores transversales para cualquier rubro, con foco en
                ventas netas, margen y fidelizacion.
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <ArrowUpRight size={20} />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-content2/55 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                Ganancia Bruta (Mes)
              </p>
              <p className="mt-2 text-lg font-semibold text-foreground">
                {formatCompactCurrency(
                  dashboard.universalKpis.grossProfit.month,
                  currency,
                )}
              </p>
            </div>

            <div className="rounded-2xl bg-content2/55 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                Margen Bruto (Mes)
              </p>
              <p className="mt-2 text-lg font-semibold text-foreground">
                {dashboard.universalKpis.grossMarginPct.month.toFixed(1)}%
              </p>
            </div>

            <div className="rounded-2xl bg-content2/55 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                Crecimiento Mensual
              </p>
              <p className="mt-2 text-lg font-semibold text-foreground">
                {dashboard.universalKpis.growth.salesMonthVsPreviousMonthPct >=
                0
                  ? "+"
                  : ""}
                {dashboard.universalKpis.growth.salesMonthVsPreviousMonthPct.toFixed(
                  1,
                )}
                %
              </p>
            </div>

            <div className="rounded-2xl bg-content2/55 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-default-500">
                Nuevos vs Recurrentes
              </p>
              <p className="mt-2 text-lg font-semibold text-foreground">
                {dashboard.universalKpis.customers.newThisMonth}/
                {dashboard.universalKpis.customers.returningThisMonth}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
