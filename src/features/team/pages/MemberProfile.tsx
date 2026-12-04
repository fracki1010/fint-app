import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Pencil, Percent } from "lucide-react";
import { useMemberCommissions } from "@features/team/hooks/useMemberCommissions";
import { UpdateTeamMemberPayload, useTeam } from "@features/team/hooks/useTeam";
import { DrawerMode, MemberPanel } from "@features/team/pages/Team";
import { useAppToast } from "@features/notifications/components/AppToast";
import { formatCurrency } from "@shared/utils/currency";
import { getErrorMessage } from "@shared/utils/errors";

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

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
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

  const { member, summary, payments } = profile;
  const canPay = summary.balance > 0 && !isRegistering;

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);

    try {
      await registerPayment({ amount: value, note: note.trim() || undefined });
      setAmount("");
      setNote("");
      showToast({ variant: "success", message: "Pago registrado" });
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "No se pudo registrar el pago"),
      });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-4 lg:max-w-3xl lg:px-6">
      <Link
        className="inline-flex items-center gap-1 text-sm text-primary"
        to="/team"
      >
        <ArrowLeft size={14} /> Volver al equipo
      </Link>

      <div className="flex justify-end">
        <button
          className="inline-flex items-center gap-2 rounded-xl border border-primary/30 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
          type="button"
          onClick={() => setPanelOpen(true)}
        >
          <Pencil size={14} />
          Editar
        </button>
      </div>

      <div>
        <h1 className="text-xl font-bold text-foreground">{member.fullName}</h1>
        <p className="text-xs text-default-500">{member.email}</p>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-default-500">
          {member.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} /> {member.location.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Percent size={12} /> Comisión {member.commissionPercent}% sobre el
            margen
          </span>
          {!member.isActive && <span className="text-danger">Inactivo</span>}
        </div>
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
        <StatCard label="Pagado" value={formatCurrency(summary.totalPaid)} />
        <StatCard
          highlight
          label="Saldo a pagar"
          value={formatCurrency(summary.balance)}
        />
      </div>

      <form
        className="space-y-3 rounded-2xl border border-default-200 bg-content1 p-4"
        onSubmit={handlePayment}
      >
        <p className="text-sm font-semibold text-foreground">Registrar pago</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2fr]">
          <div>
            <label
              className="mb-1.5 block text-xs font-semibold text-default-500"
              htmlFor="commission-amount"
            >
              Monto
            </label>
            <input
              required
              className="corp-input w-full"
              id="commission-amount"
              max={summary.balance}
              min={0.01}
              step="0.01"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <label
              className="mb-1.5 block text-xs font-semibold text-default-500"
              htmlFor="commission-note"
            >
              Nota (opcional)
            </label>
            <input
              className="corp-input w-full"
              id="commission-note"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <button
          className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
          disabled={!canPay}
          type="submit"
        >
          {isRegistering ? "Registrando..." : "Registrar pago"}
        </button>
        {summary.balance <= 0 && (
          <p className="text-xs text-default-500">No hay saldo pendiente.</p>
        )}
      </form>

      <div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-widest text-default-400">
          Pagos realizados
        </p>
        {payments.length === 0 ? (
          <p className="px-1 text-sm text-default-500">
            Todavía no se registraron pagos.
          </p>
        ) : (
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
                    <p className="truncate text-xs text-default-500">
                      {p.note}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-default-500">
                  {new Date(p.paidAt).toLocaleDateString("es-AR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
