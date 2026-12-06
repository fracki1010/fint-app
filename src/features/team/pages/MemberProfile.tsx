import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Pencil, Percent, Wallet } from "lucide-react";
import {
  useCommissionPayments,
  useMemberCommissions,
} from "@features/team/hooks/useMemberCommissions";
import { UpdateTeamMemberPayload, useTeam } from "@features/team/hooks/useTeam";
import { useProducts } from "@features/products/hooks/useProducts";
import { CommissionPaymentDrawer } from "@features/team/components/CommissionPaymentDrawer";
import { DrawerMode, MemberPanel } from "@features/team/pages/Team";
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

function PaymentsHistory({ memberId }: { memberId: string }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { payments, total, loading, error } = useCommissionPayments(memberId, {
    from: from || undefined,
    to: to || undefined,
  });
  const filtered = Boolean(from || to);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-default-200 bg-content1 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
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
        <button
          className="rounded-xl border border-default-200 bg-default-50 px-3 py-2.5 text-sm font-semibold text-foreground transition hover:bg-default-100 disabled:opacity-50"
          disabled={!filtered}
          type="button"
          onClick={() => {
            setFrom("");
            setTo("");
          }}
        >
          Limpiar
        </button>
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
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<DrawerMode>("edit");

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
            <div className="flex items-center justify-between gap-3">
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
            </div>
            {productRates.length > 0 && (
              <ul className="divide-y divide-default-200 text-sm">
                {productRates.map((r) => (
                  <li
                    key={r.productId}
                    className="flex items-center justify-between py-2"
                  >
                    <span className="truncate text-foreground">{r.name}</span>
                    <span className="shrink-0 font-semibold text-foreground">
                      {r.percent}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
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
