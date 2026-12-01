import { useState, useMemo } from "react";
import { Button } from "@heroui/button";
import { Chip } from "@heroui/chip";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  FileText,
  Clock,
  PackageCheck,
  ShoppingBag,
  Download,
  BadgeCheck,
  Truck,
  Ban,
  Receipt,
  CheckCircle2,
  XCircle,
  DollarSign,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Purchase,
  PurchaseStatus,
  PaymentCondition,
  PaymentStatus,
} from "@features/purchases/types";
import { formatCurrency } from "@shared/utils/currency";
import { formatDateShort } from "@shared/utils/date";
import api from "@shared/api/axios";
import {
  useReceipts,
  useCreateReceipt,
} from "@features/purchases/hooks/useReceipts";

import ReceiveModal from "./ReceiveModal";

// ── Constants ──────────────────────────────────────────────────────────

const STATUS_LABELS: Record<PurchaseStatus, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmada",
  RECEIVED: "Recibida",
  CANCELLED: "Cancelada",
};

const PAYMENT_LABELS: Record<PaymentCondition, string> = {
  CASH: "Contado",
  CREDIT: "Crédito",
  CREDIT_15: "Crédito 15d",
  CREDIT_30: "Crédito 30d",
  CREDIT_45: "Crédito 45d",
  CREDIT_60: "Crédito 60d",
  CREDIT_90: "Crédito 90d",
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pendiente",
  PAID: "Pagado",
  PARTIAL: "Parcial",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
  mercadopago: "Mercado Pago",
  check: "Cheque",
  other: "Otro",
};

// ── Helpers ─────────────────────────────────────────────────────────────

function getSupplierName(
  supplier: string | { _id: string; name?: string; company?: string },
) {
  if (typeof supplier === "object" && supplier) {
    return supplier.company || supplier.name || "Proveedor desconocido";
  }

  return "Proveedor desconocido";
}

function getSupplierId(
  supplier: string | { _id: string; name?: string; company?: string },
): string | null {
  if (typeof supplier === "object" && supplier) {
    return supplier._id;
  }

  return null;
}

function getSupplyName(
  supply: string | { _id: string; name?: string; sku?: string | null },
) {
  if (typeof supply === "object" && supply) {
    return supply.name || "Insumo";
  }

  return "Insumo";
}

function getProductName(
  product: string | { _id: string; name?: string; sku?: string | null },
) {
  if (typeof product === "object" && product) {
    return product.name || "Producto";
  }

  return "Producto";
}

function getItemName(item: { supply?: any; product?: any }) {
  if (item.product) return getProductName(item.product);

  return getSupplyName(item.supply as any);
}

function formatId(id: string) {
  return `#${id.slice(-6).toUpperCase()}`;
}

// ── Props ───────────────────────────────────────────────────────────────

interface PurchaseDetailPanelProps {
  purchase: Purchase | null;
  loading: boolean;
  currency: string;
  isHeaderCompact: boolean;
  isConfirming: boolean;
  isReceiving: boolean;
  isCancelling: boolean;
  onBack: () => void;
  onConfirm: () => void;
  onReceive: () => void;
  onCancel: () => void;
}

// ── Component ───────────────────────────────────────────────────────────

export default function PurchaseDetailPanel({
  purchase: selectedPurchase,
  loading: detailLoading,
  currency,
  isHeaderCompact,
  isConfirming,
  isReceiving: _isReceiving,
  isCancelling,
  onBack,
  onConfirm,
  onReceive: _onReceive,
  onCancel,
}: PurchaseDetailPanelProps) {
  const [showReceiveModal, setShowReceiveModal] = useState(false);

  const { data: receipts = [] } = useReceipts(selectedPurchase?._id);
  const createReceipt = useCreateReceipt();

  const handleCreateReceipt = async (
    data: Parameters<typeof createReceipt.mutateAsync>[0]["data"],
  ) => {
    if (!selectedPurchase) return;
    await createReceipt.mutateAsync({
      purchaseId: selectedPurchase._id,
      data,
    });
  };

  // Compute reception status from receipts
  const receptionTotals = useMemo(() => {
    if (!selectedPurchase || receipts.length === 0) return null;
    const receivedMap = new Map<string, number>();

    for (const r of receipts) {
      for (const item of r.items) {
        const pid =
          typeof item.product === "string"
            ? item.product
            : item.product?._id || "";

        receivedMap.set(pid, (receivedMap.get(pid) || 0) + item.quantity);
      }
    }
    const allFullyReceived = selectedPurchase.items.every((item) => {
      const pid =
        typeof item.product === "string"
          ? item.product
          : item.product?._id || "";

      return (receivedMap.get(pid) || 0) >= item.quantity;
    });

    return { receivedMap, allFullyReceived };
  }, [selectedPurchase, receipts]);

  const isFullyReceived = receptionTotals?.allFullyReceived ?? false;

  const status = selectedPurchase?.status;

  if (!selectedPurchase) {
    return (
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background pb-28 font-sans lg:max-w-4xl lg:pb-8">
        <header
          className={`app-topbar sticky top-0 z-30 transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-300 ${
            isHeaderCompact ? "px-4 pb-3 pt-3" : "px-6 pb-4 pt-6"
          }`}
        >
          <button
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-default-500 hover:text-foreground transition-colors"
            onClick={onBack}
          >
            <ArrowUpRight className="rotate-180" size={14} />
            Volver
          </button>
        </header>
        <div className="flex-1 px-6 pb-28">
          {detailLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-default-400">
              <Loader2 className="mb-4 animate-spin" size={32} />
              <p className="text-sm font-medium">Cargando detalle...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20">
              <ShoppingBag className="mb-4 text-default-300" size={48} />
              <p className="text-sm font-semibold text-foreground">
                Compra no encontrada
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background pb-28 font-sans lg:max-w-4xl lg:pb-8">
      <header
        className={`app-topbar sticky top-0 z-30 transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-300 ${
          isHeaderCompact ? "px-4 pb-3 pt-3" : "px-6 pb-4 pt-6"
        }`}
      >
        <button
          className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-default-500 hover:text-foreground transition-colors"
          onClick={onBack}
        >
          <ArrowUpRight className="rotate-180" size={14} />
          Volver
        </button>
        <p
          className={`section-kicker transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-200 ${isHeaderCompact ? "mt-1 text-[10px] opacity-80" : "mt-3 opacity-100"}`}
        >
          Detalle de Compra
        </p>
        <h1
          className={`font-bold tracking-[-0.03em] text-foreground transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-300 ${
            isHeaderCompact ? "mt-1 text-xl" : "mt-2 text-[28px]"
          }`}
        >
          {formatId(selectedPurchase._id)}
        </h1>
      </header>

      <div className="flex-1 px-6 pb-28">
        <div className="space-y-5 pt-4">
          {/* Status & payment badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <Chip
              color={
                status === "DRAFT"
                  ? "default"
                  : status === "CONFIRMED"
                    ? "primary"
                    : status === "RECEIVED"
                      ? "success"
                      : "danger"
              }
              size="sm"
              variant="flat"
            >
              {STATUS_LABELS[selectedPurchase.status]}
            </Chip>
            <Chip
              color={
                selectedPurchase.paymentCondition === "CASH"
                  ? "success"
                  : "warning"
              }
              size="sm"
              variant="flat"
            >
              {PAYMENT_LABELS[selectedPurchase.paymentCondition]}
            </Chip>
            {selectedPurchase.paymentStatus && (
              <Chip
                color={
                  selectedPurchase.paymentStatus === "PAID"
                    ? "success"
                    : selectedPurchase.paymentStatus === "PARTIAL"
                      ? "warning"
                      : "default"
                }
                size="sm"
                variant="flat"
              >
                {PAYMENT_STATUS_LABELS[selectedPurchase.paymentStatus]}
              </Chip>
            )}
            {(status === "CONFIRMED" || status === "RECEIVED") && (
              <Button
                className="ml-auto"
                size="sm"
                startContent={<Download size={14} />}
                variant="light"
                onPress={async () => {
                  try {
                    const response = await api.get(
                      `/purchases/${selectedPurchase._id}/pdf`,
                      {
                        responseType: "blob",
                      },
                    );
                    const url = URL.createObjectURL(response.data);
                    const link = document.createElement("a");

                    link.href = url;
                    link.download = `compra_${selectedPurchase._id}.pdf`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                  } catch {
                    // Error silencioso
                  }
                }}
              >
                PDF
              </Button>
            )}
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-divider/15 bg-gradient-to-br from-content1 to-content2/60 p-5">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-default-400">
                <Building2 size={13} />
                Proveedor
              </div>
              {(() => {
                const supplierId = getSupplierId(selectedPurchase.supplier);
                const supplierName = getSupplierName(selectedPurchase.supplier);

                return supplierId ? (
                  <Link
                    className="mt-3 block text-lg font-bold text-foreground hover:text-primary transition-colors"
                    to={`/supplier-account/${supplierId}`}
                  >
                    {supplierName}
                    <span className="ml-1.5 text-[10px] font-normal text-primary opacity-0 hover:opacity-100 transition-opacity">
                      → Ver cuenta
                    </span>
                  </Link>
                ) : (
                  <p className="mt-3 text-lg font-bold text-foreground">
                    {supplierName}
                  </p>
                );
              })()}
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-default-500">
                <Calendar size={11} />
                {formatDateShort(selectedPurchase.date)}
              </div>
            </div>
            <div className="rounded-2xl border border-blue-500/15 bg-gradient-to-br from-blue-500/5 to-blue-600/5 p-5">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-default-400">
                <Receipt size={13} />
                Importe Total
              </div>
              <p className="mt-3 text-2xl font-bold font-mono text-foreground">
                {formatCurrency(selectedPurchase.total, currency)}
              </p>
              <p className="mt-2 text-[11px] text-default-500">
                {selectedPurchase.items.length} item
                {selectedPurchase.items.length !== 1 ? "s" : ""}
                {" · "}
                {formatCurrency(selectedPurchase.subtotal, currency)} subtotal
              </p>
            </div>
          </div>

          {/* Items */}
          <div className="rounded-2xl border border-divider/15 bg-gradient-to-br from-content1 to-content2/40 p-5">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-default-500">
              <PackageCheck size={13} />
              Items de la compra
            </h3>
            <div className="mt-4 space-y-2">
              {selectedPurchase.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl bg-content2/50 px-4 py-3 transition-colors hover:bg-content2/80"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {getItemName(item)}
                    </p>
                    <p className="mt-0.5 text-xs text-default-500 font-mono">
                      {item.quantity} ×{" "}
                      {formatCurrency(item.unitCost, currency)}
                    </p>
                  </div>
                  <p className="ml-4 text-sm font-bold font-mono text-foreground">
                    {formatCurrency(item.lineTotal, currency)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-divider/10 pt-4 text-sm">
              <div className="flex justify-between text-default-500">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-foreground">
                  {formatCurrency(selectedPurchase.subtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between text-default-500">
                <span>Impuesto</span>
                <span className="font-mono font-semibold text-foreground">
                  {formatCurrency(selectedPurchase.tax, currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-divider/10 pt-1.5 text-base font-bold text-foreground">
                <span>Total</span>
                <span className="font-mono">
                  {formatCurrency(selectedPurchase.total, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment info */}
          {(selectedPurchase.paymentMethod ||
            (selectedPurchase.paidAmount && selectedPurchase.paidAmount > 0) ||
            selectedPurchase.paymentStatus === "PARTIAL") && (
            <div className="rounded-2xl border border-divider/15 bg-gradient-to-br from-content1 to-content2/40 p-5">
              <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-default-500">
                <DollarSign size={13} />
                Información de pago
              </h3>
              <div className="mt-3 space-y-2">
                {selectedPurchase.paymentMethod && (
                  <div className="flex justify-between text-sm">
                    <span className="text-default-500">Método</span>
                    <span className="font-semibold text-foreground capitalize">
                      {PAYMENT_METHOD_LABELS[selectedPurchase.paymentMethod] ||
                        selectedPurchase.paymentMethod}
                    </span>
                  </div>
                )}
                {(selectedPurchase.paidAmount || 0) > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-default-500">Pagado</span>
                    <span className="font-semibold font-mono text-foreground">
                      {formatCurrency(
                        selectedPurchase.paidAmount || 0,
                        currency,
                      )}
                    </span>
                  </div>
                )}
                {selectedPurchase.paymentStatus === "PARTIAL" && (
                  <div className="flex justify-between text-sm">
                    <span className="text-default-500">Saldo pendiente</span>
                    <span className="font-semibold font-mono text-amber-500">
                      {formatCurrency(
                        selectedPurchase.total -
                          (selectedPurchase.paidAmount || 0),
                        currency,
                      )}
                    </span>
                  </div>
                )}
                {selectedPurchase.paidAt && (
                  <div className="flex justify-between text-sm">
                    <span className="text-default-500">Pagado el</span>
                    <span className="font-semibold text-foreground">
                      {formatDateShort(selectedPurchase.paidAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {selectedPurchase.notes && (
            <div className="rounded-2xl border border-divider/15 bg-gradient-to-br from-content1 to-content2/40 p-5">
              <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-default-500">
                <FileText size={13} />
                Notas
              </h3>
              <p className="mt-3 text-sm text-default-600 leading-relaxed">
                {selectedPurchase.notes}
              </p>
            </div>
          )}

          {/* Remitos */}
          {receipts.length > 0 && (
            <div className="rounded-2xl border border-divider/15 bg-gradient-to-br from-content1 to-content2/40 p-5">
              <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-default-500">
                <PackageCheck size={13} />
                Remitos ({receipts.length})
              </h3>
              <div className="mt-3 space-y-3">
                {receipts.slice(0, 3).map((receipt) => (
                  <div
                    key={receipt._id}
                    className="rounded-xl border border-divider/20 bg-content2/30 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-foreground">
                        {formatDateShort(receipt.date)} ·{" "}
                        <span className="text-default-500">
                          {receipt.items.length} item
                          {receipt.items.length !== 1 ? "s" : ""}
                        </span>
                      </p>
                      <span className="text-xs font-bold text-success">
                        {formatCurrency(
                          receipt.items.reduce((s, i) => s + i.lineTotal, 0),
                          currency,
                        )}
                      </span>
                    </div>
                    {receipt.notes && (
                      <p className="text-[11px] text-default-500">
                        {receipt.notes}
                      </p>
                    )}
                    <div className="space-y-1">
                      {receipt.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-[11px]"
                        >
                          <span className="text-default-500">
                            {typeof item.product === "object"
                              ? item.product?.name || "Producto"
                              : "Producto"}
                            <span className="text-default-400">
                              {" "}
                              × {item.quantity}
                            </span>
                          </span>
                          <span className="font-medium text-foreground">
                            {formatCurrency(item.lineTotal, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {receipts.length > 3 && (
                  <p className="text-xs text-center text-default-500">
                    +{receipts.length - 3} remitos más
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Timeline history */}
          <div className="rounded-2xl border border-divider/15 bg-gradient-to-br from-content1 to-content2/40 p-5">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-default-500">
              <Clock size={13} />
              Historial
            </h3>
            <div className="mt-4 space-y-0">
              {selectedPurchase.createdAt && (
                <div className="flex gap-4 pb-4 relative">
                  <div className="flex flex-col items-center">
                    <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/15 text-blue-500">
                      <FileText size={13} />
                    </div>
                    <div className="mt-0 w-px flex-1 bg-divider/20" />
                  </div>
                  <div className="pb-2">
                    <p className="text-sm font-semibold text-foreground">
                      Orden creada
                    </p>
                    <p className="mt-0.5 text-xs text-default-500">
                      {new Date(selectedPurchase.createdAt).toLocaleString(
                        "es-AR",
                        {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </p>
                  </div>
                </div>
              )}
              {selectedPurchase.status === "CONFIRMED" &&
                selectedPurchase.createdAt && (
                  <div className="flex gap-4 pb-4 relative">
                    <div className="flex flex-col items-center">
                      <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                        <BadgeCheck size={13} />
                      </div>
                      <div className="mt-0 w-px flex-1 bg-divider/20" />
                    </div>
                    <div className="pb-2">
                      <p className="text-sm font-semibold text-foreground">
                        Compra confirmada
                      </p>
                      <p className="mt-0.5 text-xs text-blue-500 font-medium">
                        Pendiente de recepción
                      </p>
                    </div>
                  </div>
                )}
              {selectedPurchase.receivedAt && (
                <div className="flex gap-4 pb-4 relative">
                  <div className="flex flex-col items-center">
                    <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                      <Truck size={13} />
                    </div>
                    <div className="mt-0 w-px flex-1 bg-divider/20" />
                  </div>
                  <div className="pb-2">
                    <p className="text-sm font-semibold text-foreground">
                      Mercadería recibida
                    </p>
                    <p className="mt-0.5 text-xs text-default-500">
                      {new Date(selectedPurchase.receivedAt).toLocaleString(
                        "es-AR",
                        {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </p>
                  </div>
                </div>
              )}
              {selectedPurchase.cancelledAt && (
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full bg-red-500/15 text-red-500">
                      <Ban size={13} />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Compra cancelada
                    </p>
                    <p className="mt-0.5 text-xs text-default-500">
                      {new Date(selectedPurchase.cancelledAt).toLocaleString(
                        "es-AR",
                        {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Contextual actions */}
          <div className="flex gap-3 pt-1">
            {status === "DRAFT" && (
              <>
                <Button
                  className="flex-1"
                  color="primary"
                  isLoading={isConfirming}
                  startContent={
                    isConfirming ? null : <CheckCircle2 size={18} />
                  }
                  onPress={onConfirm}
                >
                  Confirmar
                </Button>
                <Button
                  className="flex-1"
                  color="danger"
                  isLoading={isCancelling}
                  startContent={isCancelling ? null : <XCircle size={18} />}
                  onPress={onCancel}
                >
                  Cancelar
                </Button>
              </>
            )}
            {status === "CONFIRMED" && !isFullyReceived && (
              <>
                <Button
                  className="flex-1"
                  color="success"
                  startContent={<PackageCheck size={18} />}
                  onPress={() => setShowReceiveModal(true)}
                >
                  {receipts.length > 0 ? "Agregar remito" : "Recibir"}
                </Button>
                <Button
                  className="flex-1"
                  color="danger"
                  isLoading={isCancelling}
                  startContent={isCancelling ? null : <XCircle size={18} />}
                  variant="flat"
                  onPress={onCancel}
                >
                  Cancelar
                </Button>
              </>
            )}
            {status === "CONFIRMED" && isFullyReceived && (
              <div className="flex-1 rounded-2xl border border-divider/20 bg-emerald-500/10 px-4 py-3.5 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <PackageCheck className="inline mr-1" size={14} />
                Completamente recibido
              </div>
            )}
            {(status === "CONFIRMED" || status === "RECEIVED") &&
              selectedPurchase?.paymentStatus !== "PAID" && (
                <Button
                  as={Link}
                  className="flex-1"
                  color="secondary"
                  startContent={<DollarSign size={18} />}
                  to={`/supplier-payments/new?supplierId=${getSupplierId(selectedPurchase.supplier) || ""}&purchaseId=${selectedPurchase._id}`}
                >
                  Ir a Orden de Pago
                </Button>
              )}
            {selectedPurchase?.paymentStatus === "PAID" && (
              <div className="flex-1 rounded-2xl border border-divider/20 bg-emerald-500/10 px-4 py-3.5 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="inline mr-1" size={14} />
                Compra pagada
              </div>
            )}
            {status === "CANCELLED" && (
              <div className="flex-1 rounded-2xl border border-divider/20 bg-content2/40 px-4 py-3.5 text-center text-xs text-default-500">
                Esta compra ya fue cancelada y no admite más acciones.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Receive Modal ──────────────────────────────────────── */}
      {showReceiveModal && selectedPurchase && (
        <ReceiveModal
          alreadyReceived={receptionTotals?.receivedMap ?? null}
          currency={currency}
          isDesktop={true}
          isOpen={showReceiveModal}
          purchase={selectedPurchase}
          onClose={() => setShowReceiveModal(false)}
          onSubmit={handleCreateReceipt}
        />
      )}
    </div>
  );
}
