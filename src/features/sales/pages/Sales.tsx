import { SkeletonRow } from "@shared/components/skeleton/primitives";
import { Skeleton } from "@shared/components/skeleton/primitives";
import { SalesListSkeleton } from "@shared/components/skeleton/screens";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  ReceiptText,
  CircleDollarSign,
  FileDown,
  ChevronRight,
  TrendingUp,
  CheckCircle2,
  ScanBarcode,
  Upload,
  ChevronDown,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Button } from "@heroui/button";
import { BulkImportModal } from "@features/sales/components/BulkImportModal";
import {
  SalesStatus,
  useInfiniteOrders,
} from "@features/sales/hooks/useOrders";
import { useMobileHeaderCompact } from "@shared/hooks/useMobileHeaderCompact";
import { useIsDesktop } from "@shared/hooks/useIsDesktop";
import { useSettings } from "@features/settings/hooks/useSettings";
import { useAuth } from "@features/auth/hooks/useAuth";
import { formatCompactCurrency } from "@shared/utils/currency";
import { getClientName, getClientPhone } from "@shared/utils/entity";
import { PaginationBar } from "@shared/components/PaginationBar";
import { StatusBadge } from "@shared/components/StatusBadge";
import { OrderDetailPanel } from "@features/sales/components/OrderDetailPanel";
import { getCommercialStatus } from "@features/sales/utils/salesUtils";
import { getPaymentLabel } from "@features/sales/utils/payment";
import { useLocations } from "@features/locations/hooks/useLocations";
import { formatDate } from "@shared/utils/date";
import { useTeam } from "@features/team/hooks/useTeam";

const SALES_STATUS_OPTIONS: SalesStatus[] = [
  "Pendiente",
  "Confirmada",
  "Cancelada",
];

const PAYMENT_METHODS = [
  "cash",
  "card",
  "transfer",
  "mercadopago",
  "check",
  "other",
] as const;
const SOURCES = ["WhatsApp", "Dashboard"] as const;

// ── Detail panel content ──────────────────────────────────────────────

// ── Main page ─────────────────────────────────────────────────────────

export default function SalesPage() {
  const navigate = useNavigate();
  const { orderId } = useParams<{ orderId?: string }>();
  const isDesktop = useIsDesktop();
  const isHeaderCompact = useMobileHeaderCompact();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [placeFilter, setPlaceFilter] = useState<string>("");
  // Seller lives in the URL so a member profile can link straight to their sales.
  const [searchParams, setSearchParams] = useSearchParams();
  const sellerFilter = searchParams.get("seller") ?? "";
  const { data: locations = [] } = useLocations();
  const {
    orders,
    total,
    loading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteOrders(20, {
    locationId: placeFilter || undefined,
    sellerId: sellerFilter || undefined,
  });
  const { settings } = useSettings();
  const currency = settings?.currency || "USD";
  // Sucursal sells at prices it types itself and must not see any sales amounts.
  const { user } = useAuth();
  const isSucursal = user?.role === "sucursal";
  const { members: teamMembers } = useTeam({ enabled: !isSucursal });
  const setSellerFilter = (sellerId: string) =>
    setSearchParams(sellerId ? { seller: sellerId } : {}, { replace: true });

  const DESKTOP_PAGE_SIZE = 15;
  const [desktopPage, setDesktopPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | SalesStatus>("all");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("");
  const [deliveryFilter, setDeliveryFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const salesFilterCount =
    (activeFilter !== "all" ? 1 : 0) +
    (paymentStatusFilter ? 1 : 0) +
    (paymentMethodFilter ? 1 : 0) +
    (deliveryFilter ? 1 : 0) +
    (sourceFilter ? 1 : 0) +
    (placeFilter ? 1 : 0) +
    (sellerFilter ? 1 : 0);

  // Date filters
  type DateFilter =
    | "today"
    | "yesterday"
    | "7days"
    | "month"
    | "90days"
    | "custom";
  const [dateFilter, setDateFilter] = useState<DateFilter>("today");
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);

  const safeOrders = useMemo(
    () =>
      orders.filter((o): o is NonNullable<typeof o> =>
        Boolean(o && typeof o === "object" && o._id),
      ),
    [orders],
  );

  const filteredOrders = useMemo(() => {
    let result = safeOrders;

    // Date filter
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);

    yesterday.setDate(yesterday.getDate() - 1);

    if (dateFilter === "today") {
      result = result.filter((o) => {
        const d = new Date(o.createdAt);

        return d >= today && d < new Date(today.getTime() + 86400000);
      });
    } else if (dateFilter === "yesterday") {
      result = result.filter((o) => {
        const d = new Date(o.createdAt);

        return d >= yesterday && d < today;
      });
    } else if (dateFilter === "7days") {
      const sevenDaysAgo = new Date(today);

      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      result = result.filter((o) => new Date(o.createdAt) >= sevenDaysAgo);
    } else if (dateFilter === "month") {
      const monthAgo = new Date(today);

      monthAgo.setMonth(monthAgo.getMonth() - 1);
      result = result.filter((o) => new Date(o.createdAt) >= monthAgo);
    } else if (dateFilter === "90days") {
      const ninetyDaysAgo = new Date(today);

      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
      result = result.filter((o) => new Date(o.createdAt) >= ninetyDaysAgo);
    } else if (dateFilter === "custom" && (customDateFrom || customDateTo)) {
      const from = customDateFrom
        ? new Date(customDateFrom)
        : new Date("1970-01-01");
      const to = customDateTo ? new Date(customDateTo) : new Date("2099-12-31");

      to.setDate(to.getDate() + 1);
      result = result.filter((o) => {
        const d = new Date(o.createdAt);

        return d >= from && d < to;
      });
    }

    if (activeFilter !== "all")
      result = result.filter((o) => getCommercialStatus(o) === activeFilter);
    if (paymentMethodFilter)
      result = result.filter((o) => o.paymentMethod === paymentMethodFilter);
    if (paymentStatusFilter)
      result = result.filter((o) => o.paymentStatus === paymentStatusFilter);
    if (deliveryFilter)
      result = result.filter((o) => o.deliveryStatus === deliveryFilter);
    if (sourceFilter) result = result.filter((o) => o.source === sourceFilter);
    if (searchQuery)
      result = result.filter(
        (o) =>
          getClientName(o.client)
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          o._id.toLowerCase().includes(searchQuery.toLowerCase()),
      );

    return result;
  }, [
    safeOrders,
    searchQuery,
    activeFilter,
    dateFilter,
    customDateFrom,
    customDateTo,
    paymentMethodFilter,
    paymentStatusFilter,
    deliveryFilter,
    sourceFilter,
  ]);

  useEffect(() => {
    setDesktopPage(1);
  }, [searchQuery, activeFilter, dateFilter, customDateFrom, customDateTo]);

  const desktopItems = isDesktop
    ? filteredOrders.slice(
        (desktopPage - 1) * DESKTOP_PAGE_SIZE,
        desktopPage * DESKTOP_PAGE_SIZE,
      )
    : filteredOrders;
  const desktopTotalPages = Math.ceil(
    (total ?? filteredOrders.length) / DESKTOP_PAGE_SIZE,
  );

  const handleDesktopNext = () => {
    const next = desktopPage + 1;

    if (
      next * DESKTOP_PAGE_SIZE > safeOrders.length &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
    setDesktopPage(next);
  };

  const exportToCsv = () => {
    const rows = filteredOrders.map((o) => [
      o.orderNumber || `#${o._id.slice(-6)}`,
      getClientName(o.client),
      getClientPhone(o.client),
      getCommercialStatus(o),
      o.paymentStatus || "Pendiente",
      o.deliveryStatus || "Pendiente",
      o.totalAmount || 0,
      formatDate(o.createdAt),
      o.items?.length || 0,
    ]);

    const header =
      "Pedido,Cliente,Telefono,Estado,Pago,Entrega,Total,Fecha,Items";
    const csv = [header, ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    const filterLabel =
      dateFilter === "today"
        ? "hoy"
        : dateFilter === "yesterday"
          ? "ayer"
          : dateFilter;

    link.download = `ventas_${filterLabel}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  };

  // Canceled sales are not billed, so they stay out of the total.
  const totalSales = useMemo(
    () =>
      safeOrders.reduce(
        (sum, o) =>
          o.salesStatus === "Cancelada" ? sum : sum + (o.totalAmount || 0),
        0,
      ),
    [safeOrders],
  );

  const confirmedCount = useMemo(
    () =>
      safeOrders.filter((o) => getCommercialStatus(o) === "Confirmada").length,
    [safeOrders],
  );
  const paidCount = useMemo(
    () => safeOrders.filter((o) => o.paymentStatus === "Pagado").length,
    [safeOrders],
  );

  useEffect(() => {
    const target = loadMoreRef.current;

    if (!target || !hasNextPage || isDesktop) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: "240px 0px" },
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    filteredOrders.length,
    isDesktop,
  ]);

  // Mobile: show full-screen detail when orderId is set
  if (!isDesktop && orderId) {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <OrderDetailPanel
          currency={currency}
          hideMoney={isSucursal}
          hidePayment={isSucursal}
          isDesktop={false}
          orderId={orderId}
          settings={settings}
          onBack={() => navigate("/sales")}
        />
      </div>
    );
  }

  // ── List panel ──────────────────────────────────────────────────────
  const ListPanel = (
    <div
      className={`flex flex-col ${isDesktop ? "min-h-dvh" : "min-h-dvh pb-56"}`}
    >
      {/* Header */}
      <div className={`shrink-0 page-header ${isHeaderCompact ? "py-3" : ""}`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="page-title">Ventas</h1>
            {!isHeaderCompact && (
              <p className="page-subtitle">
                Seguimiento de operaciones y estados
              </p>
            )}
          </div>
          <div
            className={`flex items-center gap-1.5 ${isDesktop ? "" : "shrink-0"}`}
          >
            {isDesktop ? (
              <>
                <button
                  className="flex items-center gap-1.5 rounded-xl border border-divider/30 px-4 py-2.5 text-sm font-bold text-default-600 hover:bg-content2/60 transition"
                  title="Importar ventas desde CSV"
                  onClick={() => setIsImportModalOpen(true)}
                >
                  <Upload size={15} /> Importar
                </button>
                <Link
                  className="flex items-center gap-1.5 rounded-xl bg-primary/10 px-4 py-2.5 text-sm font-bold text-primary hover:bg-primary/20 transition"
                  to="/quick-sale"
                >
                  <ScanBarcode size={15} /> Venta Rápida
                </Link>
                <Link
                  className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25 hover:bg-primary/90 transition"
                  to="/new-operation"
                >
                  <Plus size={15} /> Nueva venta
                </Link>
                {!isSucursal && (
                  <button
                    className="flex items-center gap-1.5 rounded-xl border border-divider/30 px-4 py-2.5 text-sm font-bold text-default-600 hover:bg-content2/60 transition"
                    title="Exportar ventas filtradas"
                    onClick={exportToCsv}
                  >
                    <FileDown size={15} /> Exportar
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  aria-label="Importar ventas"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-divider/30 text-default-500 transition active:scale-90"
                  title="Importar"
                  onClick={() => setIsImportModalOpen(true)}
                >
                  <Upload size={18} />
                </button>
                {!isSucursal && (
                  <button
                    aria-label="Exportar ventas"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-divider/30 text-default-500 transition active:scale-90"
                    title="Exportar"
                    onClick={exportToCsv}
                  >
                    <FileDown size={18} />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* KPI strip */}
        {!isHeaderCompact && (
          <div
            className={`mt-4 grid gap-3 ${isDesktop ? "grid-cols-4" : "grid-cols-2"}`}
          >
            <div className="stat-card !p-4">
              <div className="flex items-center justify-between">
                <span className="stat-card-label">Operaciones</span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ReceiptText size={13} />
                </div>
              </div>
              {loading && safeOrders.length === 0 ? (
                <Skeleton className="mt-2 h-7 w-16 rounded-md" />
              ) : (
                <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                  {/* Count what the list shows: the server total ignores the date filter. */}
                  {filteredOrders.length}
                </p>
              )}
            </div>
            {!isSucursal && (
              <div className="stat-card !p-4">
                <div className="flex items-center justify-between">
                  <span className="stat-card-label">Facturado</span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <TrendingUp size={13} />
                  </div>
                </div>
                {loading && safeOrders.length === 0 ? (
                  <Skeleton className="mt-2 h-7 w-24 rounded-md" />
                ) : (
                  <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    {formatCompactCurrency(totalSales, currency)}
                  </p>
                )}
              </div>
            )}
            {isDesktop && (
              <>
                <div className="stat-card !p-4">
                  <div className="flex items-center justify-between">
                    <span className="stat-card-label">Confirmadas</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <CheckCircle2 size={13} />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                    {confirmedCount}
                  </p>
                </div>
                <div className="stat-card !p-4">
                  <div className="flex items-center justify-between">
                    <span className="stat-card-label">Pagadas</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-success/10 text-success">
                      <CircleDollarSign size={13} />
                    </div>
                  </div>
                  <p
                    className={`mt-2 text-2xl font-bold tracking-tight ${paidCount > 0 ? "text-success" : "text-foreground"}`}
                  >
                    {paidCount}
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Search */}
        <div className="mt-3 search-bar">
          <Search className="shrink-0 text-default-400" size={15} />
          <input
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-default-400 focus:outline-none"
            placeholder="Buscar por cliente o ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="text-default-400 hover:text-foreground transition"
              onClick={() => setSearchQuery("")}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Unified Filter Bar */}
      <div className="shrink-0 space-y-2 px-4 pt-3 lg:px-5">
        {/* Date pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { key: "today", label: "Hoy" },
              { key: "yesterday", label: "Ayer" },
              { key: "7days", label: "7 días" },
              { key: "month", label: "Mes" },
              { key: "90days", label: "90 días" },
              { key: "custom", label: "Otro" },
            ] as { key: DateFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.key}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                dateFilter === f.key
                  ? "bg-primary text-white shadow-md shadow-primary/25"
                  : "bg-content2/60 text-default-500 hover:bg-content2"
              }`}
              onClick={() => {
                setDateFilter(f.key);
                if (f.key === "custom") setShowCustomDatePicker(true);
                else setShowCustomDatePicker(false);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Custom date picker */}
        {showCustomDatePicker && (
          <div className="flex items-center gap-2">
            <input
              className="corp-input rounded-lg px-3 py-1.5 text-xs w-36"
              type="date"
              value={customDateFrom}
              onChange={(e) => setCustomDateFrom(e.target.value)}
            />
            <span className="text-xs text-default-400">hasta</span>
            <input
              className="corp-input rounded-lg px-3 py-1.5 text-xs w-36"
              type="date"
              value={customDateTo}
              onChange={(e) => setCustomDateTo(e.target.value)}
            />
            <button
              className="rounded-lg bg-danger/10 px-3 py-1.5 text-xs font-bold text-danger hover:bg-danger/20"
              onClick={() => {
                setCustomDateFrom("");
                setCustomDateTo("");
              }}
            >
              Limpiar
            </button>
          </div>
        )}

        {/* Filter groups row: collapsed behind a toggle on mobile */}
        {!isDesktop && (
          <button
            className="flex w-fit items-center gap-2 rounded-full bg-content2/60 px-3 py-1.5 text-xs font-bold text-default-600"
            type="button"
            onClick={() => setShowMobileFilters((prev) => !prev)}
          >
            Filtros
            {salesFilterCount > 0 && (
              <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-white">
                {salesFilterCount}
              </span>
            )}
          </button>
        )}
        {(isDesktop || showMobileFilters) && (
          <div className="flex flex-wrap gap-1.5">
            {/* Status */}
            <FilterGroup
              label="Estado"
              value={activeFilter !== "all" ? activeFilter : null}
              onClear={() => setActiveFilter("all")}
            >
              {(["all", ...SALES_STATUS_OPTIONS] as const).map((s) => (
                <button
                  key={s}
                  className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${activeFilter === s ? "bg-primary/10 text-primary" : "text-default-500"}`}
                  onClick={() => setActiveFilter(s)}
                >
                  {s === "all" ? "Todas" : s}
                </button>
              ))}
            </FilterGroup>

            {/* Payment Status */}
            <FilterGroup
              label="Pago"
              value={paymentStatusFilter || null}
              onClear={() => setPaymentStatusFilter("")}
            >
              <button
                className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${paymentStatusFilter === "Pagado" ? "bg-success/10 text-success" : "text-default-500"}`}
                onClick={() => setPaymentStatusFilter("Pagado")}
              >
                Pagado
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${paymentStatusFilter === "Pendiente" ? "bg-warning/10 text-warning" : "text-default-500"}`}
                onClick={() => setPaymentStatusFilter("Pendiente")}
              >
                Pendiente
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${paymentStatusFilter === "Parcial" ? "bg-primary/10 text-primary" : "text-default-500"}`}
                onClick={() => setPaymentStatusFilter("Parcial")}
              >
                Parcial
              </button>
            </FilterGroup>

            {/* Payment Method */}
            <FilterGroup
              label="Método"
              value={
                paymentMethodFilter
                  ? getPaymentLabel(paymentMethodFilter as any, true)
                  : null
              }
              onClear={() => setPaymentMethodFilter("")}
            >
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m}
                  className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${paymentMethodFilter === m ? "bg-primary/10 text-primary" : "text-default-500"}`}
                  onClick={() => setPaymentMethodFilter(m)}
                >
                  {getPaymentLabel(m, true)}
                </button>
              ))}
            </FilterGroup>

            {/* Delivery */}
            <FilterGroup
              label="Entrega"
              value={deliveryFilter || null}
              onClear={() => setDeliveryFilter("")}
            >
              <button
                className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${deliveryFilter === "Entregada" ? "bg-success/10 text-success" : "text-default-500"}`}
                onClick={() => setDeliveryFilter("Entregada")}
              >
                Entregada
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${deliveryFilter === "Preparando" ? "bg-primary/10 text-primary" : "text-default-500"}`}
                onClick={() => setDeliveryFilter("Preparando")}
              >
                Preparando
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${deliveryFilter === "Pendiente" ? "bg-warning/10 text-warning" : "text-default-500"}`}
                onClick={() => setDeliveryFilter("Pendiente")}
              >
                Pendiente
              </button>
            </FilterGroup>

            {/* Source */}
            {!isSucursal && (
              <FilterGroup
                label="Lugar"
                value={
                  locations.find((l) => l._id === placeFilter)?.name ?? null
                }
                onClear={() => setPlaceFilter("")}
              >
                {locations.map((l) => (
                  <button
                    key={l._id}
                    className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${placeFilter === l._id ? "bg-primary/10 text-primary" : "text-default-500"}`}
                    onClick={() => setPlaceFilter(l._id)}
                  >
                    {l.name}
                  </button>
                ))}
              </FilterGroup>
            )}
            {/* Seller */}
            {!isSucursal && (
              <FilterGroup
                label="Vendedor"
                value={
                  teamMembers.find((m) => m._id === sellerFilter)?.fullName ??
                  null
                }
                onClear={() => setSellerFilter("")}
              >
                {teamMembers.map((m) => (
                  <button
                    key={m._id}
                    className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${sellerFilter === m._id ? "bg-primary/10 text-primary" : "text-default-500"}`}
                    onClick={() => setSellerFilter(m._id)}
                  >
                    {m.fullName}
                  </button>
                ))}
              </FilterGroup>
            )}
            <FilterGroup
              label="Origen"
              value={sourceFilter || null}
              onClear={() => setSourceFilter("")}
            >
              {SOURCES.map((s) => (
                <button
                  key={s}
                  className={`px-3 py-1.5 text-xs font-bold text-left w-full rounded-lg hover:bg-content2 ${sourceFilter === s ? "bg-secondary/10 text-secondary" : "text-default-500"}`}
                  onClick={() => setSourceFilter(s)}
                >
                  {s}
                </button>
              ))}
            </FilterGroup>
          </div>
        )}
      </div>

      {/* Order list */}
      <div
        className={`flex-1 px-4 lg:px-5 ${isDesktop ? "" : "overflow-y-auto"}`}
      >
        {loading && safeOrders.length === 0 ? (
          <SalesListSkeleton />
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center text-default-400">
            <ShoppingCart size={36} />
            <p className="text-sm font-semibold text-foreground">
              Sin ventas para mostrar
            </p>
            <p className="text-xs">
              {searchQuery || activeFilter !== "all"
                ? "Probá con otros filtros."
                : "Aún no se registraron operaciones."}
            </p>
          </div>
        ) : (
          <div className="space-y-2 pb-28">
            {(isDesktop ? desktopItems : filteredOrders).map((order) => {
              const isSelected = order._id === orderId;

              return (
                <button
                  key={order._id}
                  className={`w-full rounded-2xl border px-4 py-3.5 text-left transition-[color,background-color,border-color,box-shadow,opacity,transform] ${
                    isSelected
                      ? "border-primary/30 bg-primary/8 shadow-[0_0_0_1px_rgb(var(--warm-glow)/0.15),0_4px_16px_rgb(var(--warm-glow)/0.10)]"
                      : "border-[color:rgb(var(--warm-border)/0.08)] bg-content2/40 hover:border-primary/20 hover:bg-primary/5"
                  }`}
                  onClick={() => navigate(`/sales/${order._id}`)}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isSelected ? "bg-primary/15 text-primary" : "bg-content2 text-default-400"}`}
                    >
                      <ReceiptText size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {getClientName(order.client)}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="text-[11px] text-default-400">
                          {order.orderNumber || `#${order._id.slice(-6)}`}
                        </span>
                        <span className="text-[11px] text-default-400">·</span>
                        <span className="text-[11px] text-default-400">
                          {new Date(order.createdAt).toLocaleDateString(
                            "es-AR",
                            { day: "2-digit", month: "short" },
                          )}
                        </span>
                        <span className="text-[11px] text-default-400">·</span>
                        <span className="text-[11px] text-default-400">
                          {new Date(order.createdAt).toLocaleTimeString("es-AR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {!isDesktop && (
                          <StatusBadge
                            label={order.paymentStatus || "Pendiente"}
                          />
                        )}
                      </div>
                    </div>
                    {isDesktop && (
                      <div className="shrink-0 flex items-center gap-1">
                        <StatusBadge label={order.salesStatus || "Pendiente"} />
                        <StatusBadge
                          label={order.paymentStatus || "Pendiente"}
                        />
                        <StatusBadge
                          label={order.deliveryStatus || "Pendiente"}
                        />
                      </div>
                    )}
                    {!isSucursal && (
                      <div className="shrink-0 text-right">
                        {isDesktop && (
                          <p className="text-[10px] uppercase tracking-[0.12em] text-default-400">
                            Importe
                          </p>
                        )}
                        <p className="text-sm font-bold text-foreground">
                          {formatCompactCurrency(
                            Number(order.totalAmount || 0),
                            currency,
                          )}
                        </p>
                      </div>
                    )}
                    {isDesktop && (
                      <ChevronRight
                        className={`shrink-0 transition-colors ${isSelected ? "text-primary" : "text-default-300"}`}
                        size={14}
                      />
                    )}
                  </div>
                </button>
              );
            })}

            {!isDesktop && (
              <>
                <div ref={loadMoreRef} className="h-4 w-full" />
                {isFetchingNextPage && (
                  <SkeletonRow leading="tile" lines={2} trailing={false} />
                )}
                {!hasNextPage && safeOrders.length > 0 && (
                  <p className="py-3 text-center text-[11px] text-default-400">
                    Fin del historial
                  </p>
                )}
              </>
            )}
            {isDesktop && (
              <PaginationBar
                from={(desktopPage - 1) * DESKTOP_PAGE_SIZE + 1}
                loading={isFetchingNextPage}
                page={desktopPage}
                to={Math.min(
                  desktopPage * DESKTOP_PAGE_SIZE,
                  total ?? filteredOrders.length,
                )}
                total={total ?? filteredOrders.length}
                totalPages={desktopTotalPages}
                onNext={handleDesktopNext}
                onPrev={() => setDesktopPage((p) => p - 1)}
              />
            )}
          </div>
        )}
      </div>

      {/* Mobile FABs */}
      {!isDesktop && (
        <div className="fixed bottom-24 right-6 z-10 flex flex-col gap-3 lg:hidden">
          <Button
            isIconOnly
            as={Link}
            className="rounded-full shadow-lg shadow-primary/35"
            color="primary"
            size="lg"
            to="/new-operation"
          >
            <Plus size={24} />
          </Button>
          <Button
            isIconOnly
            as={Link}
            className="rounded-full shadow-lg shadow-primary/25"
            color="default"
            size="lg"
            to="/quick-sale"
            variant="bordered"
          >
            <ScanBarcode size={22} />
          </Button>
        </div>
      )}
    </div>
  );

  // ── Desktop slide-over layout ─────────────────────────────────────────
  if (isDesktop) {
    return (
      <div className="min-h-dvh overflow-y-auto">
        {ListPanel}
        <div
          className={`fixed inset-0 z-40 transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-300 ${orderId ? "bg-black/30 backdrop-blur-[2px]" : "pointer-events-none opacity-0"}`}
          role="presentation"
          onClick={() => navigate("/sales")}
        />
        <div
          className={`fixed right-0 top-0 z-50 h-dvh w-[min(700px,58vw)] overflow-y-auto border-l border-[color:rgb(var(--warm-border)/0.12)] bg-content1 shadow-[-24px_0_60px_rgba(40,25,15,0.28)] transition-transform duration-300 ease-in-out ${orderId ? "translate-x-0" : "translate-x-full"}`}
        >
          {orderId && (
            <OrderDetailPanel
              isDesktop
              currency={currency}
              hideMoney={isSucursal}
              hidePayment={isSucursal}
              orderId={orderId}
              settings={settings}
              onBack={() => navigate("/sales")}
              onClose={() => navigate("/sales")}
            />
          )}
        </div>

        <BulkImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
        />
      </div>
    );
  }

  // ── Mobile list layout ───────────────────────────────────────────────
  return (
    <>
      {ListPanel}
      <BulkImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </>
  );
}

// ── FilterGroup (dropdown-like filter chip) ──────────────────────────

function FilterGroup({
  label,
  value,
  onClear,
  children,
}: {
  label: string;
  value: string | null;
  onClear: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };

    if (open) document.addEventListener("mousedown", handleClick);

    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div
        className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
          value
            ? "bg-primary/10 text-primary border border-primary/20"
            : "bg-content2/60 text-default-500 hover:bg-content2 border border-transparent"
        }`}
      >
        <button
          aria-expanded={open}
          className="flex items-center gap-1"
          type="button"
          onClick={() => setOpen(!open)}
        >
          {value || label}
          {!value && <ChevronDown size={12} />}
        </button>
        {value && (
          <button
            aria-label="Limpiar selección"
            className="ml-1 text-[10px]"
            type="button"
            onClick={onClear}
          >
            ×
          </button>
        )}
      </div>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 min-w-[140px] rounded-xl border border-divider/20 bg-content1 p-1.5 shadow-xl">
          {children}
        </div>
      )}
    </div>
  );
}
