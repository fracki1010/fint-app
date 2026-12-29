import type { ProductCommission } from "@shared/types";

import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Pencil,
  Percent,
  Receipt,
  Wallet,
  X,
} from "lucide-react";
import {
  useCommissionPayments,
  useMemberCommissions,
} from "@features/team/hooks/useMemberCommissions";
import { UpdateTeamMemberPayload, useTeam } from "@features/team/hooks/useTeam";
import { useProducts } from "@features/products/hooks/useProducts";
import { CommissionPaymentDrawer } from "@features/team/components/CommissionPaymentDrawer";
import { DrawerMode, MemberPanel } from "@features/team/pages/Team";
import { Drawer, DrawerBody, DrawerContent } from "@heroui/drawer";
import { useAppToast } from "@features/notifications/components/AppToast";
import { formatCurrency } from "@shared/utils/currency";
import { getErrorMessage } from "@shared/utils/errors";

type ProfileTab = "summary" | "payments";

// YYYY-MM-DD to DD/MM/YYYY without going through Date, so the day never shifts with the time zone.
const formatDay = (day: string) => {
  const [year, month, date] = day.split("-");

  return `${date}/${month}/${year}`;
};

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${highlight ? "border-primary/40 bg-primary/10" : "border-default-200 bg-content1"}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-widest text-default-500">
        {label}
      </p>
      <p
        className={`mt-1 text-lg font-bold ${highlight ? "text-primary" : "text-foreground"}`}
      >
        {value}
      </p>
    </div>
  );
}

type PaymentPreset = "all" | "today" | "yesterday" | "month" | "range";

const PRESETS: { id: PaymentPreset; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "today", label: "Hoy" },
  { id: "yesterday", label: "Ayer" },
  { id: "month", label: "Este mes" },
  { id: "range", label: "Rango" },
];

// Local calendar day as YYYY-MM-DD, the format the API filters by.
const toDay = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
};

const presetRange = (preset: PaymentPreset): { from: string; to: string } => {
  const today = new Date();

  switch (preset) {
    case "today":
      return { from: toDay(today), to: toDay(today) };
    case "yesterday": {
      const yesterday = new Date(today);

      yesterday.setDate(today.getDate() - 1);

      return { from: toDay(yesterday), to: toDay(yesterday) };
    }
    case "month":
      return {
        from: toDay(new Date(today.getFullYear(), today.getMonth(), 1)),
        to: toDay(today),
      };
    default:
      return { from: "", to: "" };
  }
};

function PaymentsHistory({ memberId }: { memberId: string }) {
  const [preset, setPreset] = useState<PaymentPreset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { payments, total, loading, error } = useCommissionPayments(memberId, {
    from: from || undefined,
    to: to || undefined,
  });
  const filtered = Boolean(from || to);

  const choosePreset = (next: PaymentPreset) => {
    setPreset(next);
    if (next !== "range") {
      const range = presetRange(next);

      setFrom(range.from);
      setTo(range.to);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-default-200 bg-content1 p-4">
        <div aria-label="Período" className="flex flex-wrap gap-2" role="group">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              aria-pressed={preset === p.id}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${preset === p.id ? "bg-primary text-primary-foreground" : "border border-default-200 text-default-500 hover:bg-default-100"}`}
              type="button"
              onClick={() => choosePreset(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === "range" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-default-500"
                htmlFor="payments-from"
              >
                Desde
              </label>
              <input
                className="corp-input w-full"
                id="payments-from"
                max={to || undefined}
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-default-500"
                htmlFor="payments-to"
              >
                Hasta
              </label>
              <input
                className="corp-input w-full"
                id="payments-to"
                min={from || undefined}
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between px-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-default-400">
          {filtered ? "Pagos del período" : "Todos los pagos"}
        </p>
        <p className="text-sm text-default-500">
          Total:{" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(total)}
          </span>
        </p>
      </div>

      {loading && <p className="px-1 text-sm text-default-500">Cargando...</p>}
      {error && (
        <p className="px-1 text-sm text-danger">
          {getErrorMessage(error, "No se pudo cargar el historial.")}
        </p>
      )}
      {!loading && !error && payments.length === 0 && (
        <p className="px-1 text-sm text-default-500">
          {filtered
            ? "No hay pagos en ese período."
            : "Todavía no se registraron pagos."}
        </p>
      )}
      {payments.length > 0 && (
        <ul className="space-y-2">
          {payments.map((p) => (
            <li
              key={p._id}
              className="flex items-center justify-between rounded-xl border border-default-200 bg-content1 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {formatCurrency(p.amount)}
                </p>
                {p.note && (
                  <p className="truncate text-xs text-default-500">{p.note}</p>
                )}
              </div>
              <span className="shrink-0 text-xs text-default-500">
                {formatDay(p.day)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MemberProfilePage() {
  const { memberId } = useParams<{ memberId: string }>();
  const { profile, loading, error, registerPayment, isRegistering } =
    useMemberCommissions(memberId);
  const { showToast } = useAppToast();
  const {
    members,
    updateMember,
    isUpdating,
    deactivateMember,
    isDeactivating,
  } = useTeam();
  const { products } = useProducts({ enabled: !!profile });

  const [tab, setTab] = useState<ProfileTab>("summary");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [ratesOpen, setRatesOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<DrawerMode>("edit");
  const [newProductId, setNewProductId] = useState("");
  const [newPercent, setNewPercent] = useState("");

  const teamMember = members.find((m) => m._id === memberId) ?? null;

  const closePanel = () => {
    setPanelOpen(false);
    setPanelMode("edit");
  };

  const handleSaveMember = async (data: UpdateTeamMemberPayload) => {
    if (!teamMember) return;
    try {
      await updateMember({ id: teamMember._id, data });
      showToast({ variant: "success", message: "Miembro actualizado" });
      closePanel();
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "Error al actualizar"),
      });
    }
  };

  const handleDeactivateMember = async () => {
    if (!teamMember) return;
    try {
      await deactivateMember(teamMember._id);
      showToast({ variant: "success", message: "Usuario desactivado" });
      closePanel();
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "Error al desactivar"),
      });
    }
  };

  // Saves the whole per-product list; returns false when the server refuses it.
  const saveProductRates = async (next: ProductCommission[]) => {
    if (!teamMember) return false;
    try {
      await updateMember({
        id: teamMember._id,
        data: { productCommissions: next },
      });
      showToast({ variant: "success", message: "Comisiones actualizadas" });

      return true;
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "No se pudieron guardar las comisiones"),
      });

      return false;
    }
  };

  const handleAddRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await saveProductRates([
      ...currentRates,
      { productId: newProductId, percent: Number(newPercent) },
    ]);

    if (saved) {
      setNewProductId("");
      setNewPercent("");
    }
  };

  const handlePayment = async (payload: { amount: number; note?: string }) => {
    try {
      await registerPayment(payload);
      setPaymentOpen(false);
      showToast({ variant: "success", message: "Pago registrado" });
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "No se pudo registrar el pago"),
      });
    }
  };

  if (loading) {
    return (
      <div className="px-4 py-6 text-sm text-default-500">Cargando...</div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <Link
          className="inline-flex items-center gap-1 text-sm text-primary"
          to="/team"
        >
          <ArrowLeft size={14} /> Volver al equipo
        </Link>
        <p className="text-sm text-default-500">
          {getErrorMessage(error, "No se pudo cargar el perfil.")}
        </p>
      </div>
    );
  }

  const { member, summary } = profile;
  const productRates = (teamMember?.productCommissions ?? []).map((c) => ({
    productId: c.productId,
    name: products.find((p) => p._id === c.productId)?.name ?? "Producto",
    percent: c.percent,
  }));

  const currentRates: ProductCommission[] = (
    teamMember?.productCommissions ?? []
  ).map((c) => ({ productId: c.productId, percent: c.percent }));
  const assignedIds = new Set(currentRates.map((c) => c.productId));
  const availableProducts = products.filter((p) => !assignedIds.has(p._id));

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: "summary", label: "Resumen" },
    { id: "payments", label: "Pagos" },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-4 lg:max-w-3xl lg:px-6">
      <Link
        className="inline-flex items-center gap-1 text-sm text-primary"
        to="/team"
      >
        <ArrowLeft size={14} /> Volver al equipo
      </Link>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-foreground">
            {member.fullName}
          </h1>
          <p className="truncate text-xs text-default-500">{member.email}</p>
          <Link
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
            to={`/sales?seller=${member._id}`}
          >
            <Receipt size={14} /> Ver ventas de {member.fullName.split(" ")[0]}
          </Link>
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-default-500">
            {member.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {member.location.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Percent size={12} /> Comisión {member.commissionPercent}% sobre
              el margen
            </span>
            {!member.isActive && <span className="text-danger">Inactivo</span>}
          </div>
        </div>
        <button
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-primary/30 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
          type="button"
          onClick={() => setPanelOpen(true)}
        >
          <Pencil size={14} />
          Editar
        </button>
      </div>

      <MemberPanel
        deactivating={isDeactivating}
        drawerMode={panelMode}
        member={panelOpen ? teamMember : null}
        saving={isUpdating}
        onClose={closePanel}
        onDeactivate={handleDeactivateMember}
        onSaveEdit={handleSaveMember}
        onSetMode={setPanelMode}
      />

      <CommissionPaymentDrawer
        balance={summary.balance}
        isOpen={paymentOpen}
        saving={isRegistering}
        onClose={() => setPaymentOpen(false)}
        onSubmit={handlePayment}
      />

      <Drawer
        hideCloseButton
        isOpen={ratesOpen}
        placement="bottom"
        onClose={() => setRatesOpen(false)}
      >
        <DrawerContent className="max-h-[92dvh] rounded-t-3xl bg-content1">
          <DrawerBody className="overflow-y-auto px-4 py-5">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">
                Comisiones por producto
              </h2>
              <button
                aria-label="Cerrar"
                className="rounded-xl p-1.5 text-default-500 transition hover:bg-default-100"
                type="button"
                onClick={() => setRatesOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="mb-4 text-xs text-default-500">
              General {member.commissionPercent}%. Los productos de abajo usan
              su propio porcentaje.
            </p>
            {productRates.length > 0 && (
              <ul className="divide-y divide-default-200 text-sm">
                {productRates.map((r) => (
                  <li
                    key={r.productId}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <span className="truncate text-foreground">{r.name}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {r.percent}%
                      </span>
                      <button
                        aria-label={`Quitar ${r.name}`}
                        className="rounded-lg p-1.5 text-default-500 transition hover:bg-default-100 disabled:opacity-50"
                        disabled={isUpdating}
                        type="button"
                        onClick={() =>
                          saveProductRates(
                            currentRates.filter(
                              (c) => c.productId !== r.productId,
                            ),
                          )
                        }
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={handleAddRate}
            >
              <select
                required
                aria-label="Producto"
                className="corp-input w-full"
                value={newProductId}
                onChange={(e) => setNewProductId(e.target.value)}
              >
                <option value="">Elegí un producto</option>
                {availableProducts.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                required
                aria-label="Porcentaje del producto"
                className="corp-input w-full sm:w-28"
                inputMode="decimal"
                max={100}
                min={0}
                placeholder="%"
                step="any"
                type="number"
                value={newPercent}
                onChange={(e) => setNewPercent(e.target.value)}
              />
              <button
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                disabled={isUpdating || availableProducts.length === 0}
                type="submit"
              >
                {isUpdating ? "Guardando..." : "Guardar"}
              </button>
            </form>
            {availableProducts.length === 0 && (
              <p className="text-xs text-default-500">
                Ya asignaste todos los productos.
              </p>
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      <div
        className="flex gap-1 rounded-2xl border border-default-200 bg-content1 p-1"
        role="tablist"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            aria-selected={tab === t.id}
            className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${tab === t.id ? "bg-primary text-primary-foreground" : "text-default-500 hover:bg-default-100"}`}
            role="tab"
            type="button"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "summary" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatCard label="Ventas" value={String(summary.salesCount)} />
            <StatCard
              label="Total vendido"
              value={formatCurrency(summary.totalSold)}
            />
            <StatCard
              label="Comisión generada"
              value={formatCurrency(summary.totalCommission)}
            />
            <StatCard
              label="Pagado"
              value={formatCurrency(summary.totalPaid)}
            />
            <StatCard
              highlight
              label="Saldo a pagar"
              value={formatCurrency(summary.balance)}
            />
          </div>

          <div className="space-y-3 rounded-2xl border border-default-200 bg-content1 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Comisiones
                </p>
                <p className="text-xs text-default-500">
                  General {member.commissionPercent}%
                  {productRates.length > 0 &&
                    ` · ${productRates.length} ${productRates.length === 1 ? "producto con tarifa propia" : "productos con tarifa propia"}`}
                </p>
              </div>
              <button
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
                disabled={summary.balance <= 0}
                type="button"
                onClick={() => setPaymentOpen(true)}
              >
                <Wallet size={14} />
                Registrar pago
              </button>
              <button
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-primary/30 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
                type="button"
                onClick={() => setRatesOpen(true)}
              >
                <Percent size={14} />
                Por producto
              </button>
            </div>
            {summary.balance <= 0 && (
              <p className="text-xs text-default-500">
                No hay saldo pendiente.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === "payments" && <PaymentsHistory memberId={member._id} />}
    </div>
  );
}
