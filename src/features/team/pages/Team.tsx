import { useNavigate } from "react-router-dom";
import { useLocations } from "@features/locations/hooks/useLocations";
import { usePlanFeatures } from "@shared/hooks/usePlanFeatures";
import { TeamSkeleton } from "@shared/components/skeleton/screens";
import { useMemo, useState, useEffect } from "react";
import { Mail, Plus, Shield, UserCheck, UserX, X } from "lucide-react";
import { Drawer, DrawerBody, DrawerContent } from "@heroui/drawer";
import {
  useTeam,
  CreateTeamMemberPayload,
  UpdateTeamMemberPayload,
} from "@features/team/hooks/useTeam";
import { usePermissions } from "@features/auth/hooks/usePermissions";
import { getInitials } from "@shared/utils/string";
import { useAuth } from "@features/auth/hooks/useAuth";
import { ProductCommission, TeamMember, UserRole } from "@shared/types";
import { useProducts } from "@features/products/hooks/useProducts";
import { useAppToast } from "@features/notifications/components/AppToast";
import { getErrorMessage } from "@shared/utils/errors";

const ROLES: { value: UserRole; label: string; description: string }[] = [
  {
    value: "admin",
    label: "Administrador",
    description: "Acceso completo a todo el sistema",
  },
  {
    value: "ventas",
    label: "Ventas",
    description: "Clientes, pedidos y productos",
  },
  {
    value: "deposito",
    label: "Depósito",
    description: "Insumos, compras y recetas",
  },
  {
    value: "contabilidad",
    label: "Contabilidad",
    description: "Centro financiero y reportes",
  },
  {
    value: "lectura",
    label: "Solo lectura",
    description: "Puede ver todo, no modificar",
  },
  {
    value: "sucursal",
    label: "Sucursal",
    description: "Vende y ve el stock de un solo lugar",
  },
];

const ROLE_COLORS: Record<UserRole, string> = {
  sucursal: "bg-primary/15 text-primary",
  admin: "bg-primary/15 text-primary",
  ventas: "bg-success/15 text-success",
  deposito: "bg-warning/15 text-warning",
  contabilidad: "bg-secondary/15 text-secondary",
  lectura: "bg-default/15 text-default-500",
};

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== "undefined" ? window.innerWidth >= 1024 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);

    setIsDesktop(mq.matches);
    mq.addEventListener("change", handler);

    return () => mq.removeEventListener("change", handler);
  }, []);

  return isDesktop;
}

function Dialog({
  isOpen,
  onClose,
  title,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handler);

    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        role="presentation"
        onClick={onClose}
      />
      <div className="modal-surface relative z-10 w-full max-w-md rounded-2xl">
        <div className="flex items-center justify-between border-b border-[color:rgb(var(--warm-border)/0.12)] px-5 py-3.5">
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          <button
            className="rounded-xl p-1.5 text-default-500 transition hover:bg-default-100"
            type="button"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-5 pb-5 pt-4">{children}</div>
      </div>
    </div>
  );
}

type FormMode = "create" | "edit";

interface MemberFormProps {
  mode: FormMode;
  initial?: Partial<CreateTeamMemberPayload & UpdateTeamMemberPayload>;
  saving: boolean;
  onSave: (
    data: CreateTeamMemberPayload | UpdateTeamMemberPayload,
  ) => Promise<void>;
  onCancel: () => void;
}

function MemberForm({
  mode,
  initial,
  saving,
  onSave,
  onCancel,
}: MemberFormProps) {
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [password, setPassword] = useState("");
  // New members get an automatic password, emailed to them, unless the admin types one.
  const [autoPassword, setAutoPassword] = useState(mode === "create");
  const [role, setRole] = useState<UserRole>(initial?.role ?? "lectura");
  const [locationId, setLocationId] = useState(initial?.locationId ?? "");
  const [commissionPercent, setCommissionPercent] = useState(
    String(initial?.commissionPercent ?? 0),
  );
  const [productRows, setProductRows] = useState<
    { productId: string; percent: string }[]
  >(() =>
    (initial?.productCommissions ?? []).map((c: ProductCommission) => ({
      productId: c.productId,
      percent: String(c.percent),
    })),
  );
  const { data: locations = [] } = useLocations();
  const { products } = useProducts({ enabled: mode === "edit" });
  const branches = locations.filter((l) => l.kind === "sucursal");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "create") {
      await onSave({
        fullName,
        email,
        role,
        passwordType: autoPassword ? "auto" : "custom",
        ...(!autoPassword && { password }),
        ...(role === "sucursal" && { locationId }),
      });
    } else {
      const update: UpdateTeamMemberPayload = {
        fullName,
        role,
        // Only a sucursal member keeps a place; any other role clears it on the server.
        locationId: role === "sucursal" ? locationId : "",
      };

      if (password) update.password = password;
      if (role === "sucursal") {
        update.commissionPercent = Number(commissionPercent);
        update.productCommissions = productRows
          .filter((row) => row.productId)
          .map((row) => ({
            productId: row.productId,
            percent: Number(row.percent),
          }));
      }
      await onSave(update);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {role === "sucursal" && (
        <div>
          <label
            className="mb-1.5 block text-sm font-semibold text-foreground"
            htmlFor="team-174"
          >
            Sucursal <span className="text-danger">*</span>
          </label>
          <select
            required
            className="corp-input w-full"
            id="team-174"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
          >
            <option value="">Elegí una sucursal</option>
            {branches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label
          className="mb-1.5 block text-sm font-semibold text-foreground"
          htmlFor="team-193"
        >
          Nombre completo <span className="text-danger">*</span>
        </label>
        <input
          required
          autoCapitalize="words"
          autoComplete="name"
          autoCorrect="off"
          className="corp-input w-full"
          id="team-193"
          placeholder="Juan García"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
      </div>

      {mode === "create" && (
        <div>
          <label
            className="mb-1.5 block text-sm font-semibold text-foreground"
            htmlFor="team-207"
          >
            Email <span className="text-danger">*</span>
          </label>
          <input
            required
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect="off"
            className="corp-input w-full"
            id="team-207"
            inputMode="email"
            placeholder="juan@empresa.com"
            spellCheck={false}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      )}

      {mode === "create" && (
        <div className="flex items-start gap-3 rounded-xl border border-default-200 bg-default-50 p-3">
          <input
            checked={autoPassword}
            className="mt-0.5 h-4 w-4 accent-primary"
            id="team-auto-password"
            type="checkbox"
            onChange={(e) => setAutoPassword(e.target.checked)}
          />
          <label className="cursor-pointer" htmlFor="team-auto-password">
            <span className="block text-sm font-semibold text-foreground">
              Generar contraseña y enviarla por mail
            </span>
            <span className="block text-xs text-default-500">
              La persona recibe su contraseña temporal en el email. Podés
              cambiarla después.
            </span>
          </label>
        </div>
      )}

      {!(mode === "create" && autoPassword) && (
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-foreground">
            {mode === "create" ? "Contraseña" : "Nueva contraseña"}{" "}
            {mode === "create" && <span className="text-danger">*</span>}
            {mode === "edit" && (
              <span className="text-default-500">
                (dejar vacío para no cambiar)
              </span>
            )}
          </label>
          <input
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect="off"
            className="corp-input w-full"
            minLength={mode === "create" ? 6 : undefined}
            placeholder={mode === "create" ? "Mínimo 6 caracteres" : "••••••"}
            required={mode === "create"}
            spellCheck={false}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
      )}

      <div>
        <span
          className="mb-1.5 block text-sm font-semibold text-foreground"
          id="team-role-label"
        >
          Rol
        </span>
        <div
          aria-labelledby="team-role-label"
          className="mt-1 space-y-2"
          role="group"
        >
          {ROLES.map((r) => (
            <button
              key={r.value}
              className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                role === r.value
                  ? "border-primary bg-primary/10"
                  : "border-default-200 bg-default-50 hover:border-default-300 hover:bg-default-100"
              }`}
              type="button"
              onClick={() => setRole(r.value)}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-sm font-semibold ${role === r.value ? "text-primary" : "text-foreground"}`}
                >
                  {r.label}
                </span>
                {role === r.value && (
                  <Shield className="text-primary" size={14} />
                )}
              </div>
              <p className="mt-0.5 text-xs text-default-500">{r.description}</p>
            </button>
          ))}
        </div>
      </div>

      {mode === "edit" && role === "sucursal" && (
        <div>
          <label
            className="mb-1.5 block text-sm font-semibold text-foreground"
            htmlFor="team-commission"
          >
            Comisión sobre el margen (%) <span className="text-danger">*</span>
          </label>
          <input
            required
            className="corp-input w-full"
            id="team-commission"
            inputMode="decimal"
            max={100}
            min={0}
            step="any"
            type="number"
            value={commissionPercent}
            onChange={(e) => setCommissionPercent(e.target.value)}
          />
          <p className="mt-1 text-xs text-default-500">
            Se aplica a la ganancia (precio menos costo) de cada venta. Las
            ventas anteriores no cambian.
          </p>

          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Comisión por producto
            </p>
            <p className="text-xs text-default-500">
              Reemplaza el porcentaje general solo para ese producto. Los demás
              productos usan el general.
            </p>
            {productRows.map((row, index) => (
              <div
                key={index}
                className="grid grid-cols-[1fr_6rem_auto] items-center gap-2"
              >
                <select
                  required
                  aria-label="Producto"
                  className="corp-input w-full"
                  value={row.productId}
                  onChange={(e) =>
                    setProductRows((rows) =>
                      rows.map((r, i) =>
                        i === index ? { ...r, productId: e.target.value } : r,
                      ),
                    )
                  }
                >
                  <option value="">Elegí un producto</option>
                  {products
                    .filter(
                      (p) =>
                        p._id === row.productId ||
                        !productRows.some(
                          (other, i) =>
                            i !== index && other.productId === p._id,
                        ),
                    )
                    .map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                </select>
                <input
                  required
                  aria-label="Porcentaje del producto"
                  className="corp-input w-full"
                  inputMode="decimal"
                  max={100}
                  min={0}
                  step="any"
                  type="number"
                  value={row.percent}
                  onChange={(e) =>
                    setProductRows((rows) =>
                      rows.map((r, i) =>
                        i === index ? { ...r, percent: e.target.value } : r,
                      ),
                    )
                  }
                />
                <button
                  aria-label="Quitar producto"
                  className="rounded-xl p-2 text-default-500 transition hover:bg-default-100"
                  type="button"
                  onClick={() =>
                    setProductRows((rows) => rows.filter((_, i) => i !== index))
                  }
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            <button
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/10"
              type="button"
              onClick={() =>
                setProductRows((rows) => [
                  ...rows,
                  { productId: "", percent: "" },
                ])
              }
            >
              <Plus size={14} />
              Agregar producto
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <button
          className="flex-1 rounded-xl border border-default-200 bg-default-50 py-2.5 text-sm font-semibold text-foreground transition hover:bg-default-100"
          type="button"
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
          disabled={saving}
          type="submit"
        >
          {saving
            ? "Guardando..."
            : mode === "create"
              ? "Crear miembro"
              : "Guardar"}
        </button>
      </div>
    </form>
  );
}

function MemberCard({
  member,
  isSelf,
  canManage,
  onClick,
}: {
  member: TeamMember;
  isSelf: boolean;
  canManage: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`w-full rounded-2xl border border-default-200 bg-content1 p-4 text-left transition ${canManage ? "hover:border-primary/30 hover:bg-content2" : "cursor-default"} ${!member.isActive ? "opacity-50" : ""}`}
      type="button"
      onClick={canManage ? onClick : undefined}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-xs font-bold text-primary">
          {getInitials(member.fullName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-foreground">
              {member.fullName}
            </p>
            {isSelf && (
              <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                Vos
              </span>
            )}
            {!member.isActive && (
              <span className="shrink-0 rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-bold text-danger">
                Inactivo
              </span>
            )}
          </div>
          <p className="flex items-center gap-1 text-xs text-default-500">
            <Mail size={10} />
            {member.email}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${ROLE_COLORS[member.role]}`}
        >
          {member.roleLabel}
        </span>
      </div>
    </button>
  );
}

export type DrawerMode = "edit" | "confirmDeactivate";

interface MemberPanelProps {
  member: TeamMember | null;
  drawerMode: DrawerMode;
  onClose: () => void;
  onSetMode: (m: DrawerMode) => void;
  onSaveEdit: (data: UpdateTeamMemberPayload) => Promise<void>;
  onDeactivate: () => Promise<void>;
  saving: boolean;
  deactivating: boolean;
}

// Edit and deactivate a member. Reused by the member profile, and by the list only when there is no profile.
export function MemberPanel({
  member,
  drawerMode,
  onClose,
  onSetMode,
  onSaveEdit,
  onDeactivate,
  saving,
  deactivating,
}: MemberPanelProps) {
  const isDesktop = useIsDesktop();

  if (!member) return null;

  const title =
    drawerMode === "confirmDeactivate"
      ? "¿Desactivar usuario?"
      : "Editar miembro";

  const content =
    drawerMode === "edit" ? (
      <>
        <MemberForm
          initial={{
            fullName: member.fullName,
            role: member.role,
            locationId: member.location ?? "",
            commissionPercent: member.commissionPercent,
            productCommissions: member.productCommissions,
          }}
          mode="edit"
          saving={saving}
          onCancel={onClose}
          onSave={onSaveEdit}
        />
        {member.isActive && (
          <button
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-danger/30 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10"
            type="button"
            onClick={() => onSetMode("confirmDeactivate")}
          >
            <UserX size={14} />
            Desactivar usuario
          </button>
        )}
        {!member.isActive && (
          <button
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-success/30 py-2.5 text-sm font-semibold text-success transition hover:bg-success/10"
            type="button"
            onClick={() => onSaveEdit({ isActive: true })}
          >
            <UserCheck size={14} />
            Reactivar usuario
          </button>
        )}
      </>
    ) : (
      <div className="space-y-4 py-2">
        <p className="text-center text-sm text-default-500">
          <span className="font-semibold text-foreground">
            {member.fullName}
          </span>{" "}
          perderá el acceso al sistema. Podés reactivarlo en cualquier momento.
        </p>
        <div className="flex gap-2">
          <button
            className="flex-1 rounded-xl border border-default-200 bg-default-50 py-2.5 text-sm font-semibold text-foreground hover:bg-default-100"
            type="button"
            onClick={() => onSetMode("edit")}
          >
            Cancelar
          </button>
          <button
            className="flex-1 rounded-xl bg-danger py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            disabled={deactivating}
            type="button"
            onClick={onDeactivate}
          >
            {deactivating ? "Desactivando..." : "Desactivar"}
          </button>
        </div>
      </div>
    );

  if (isDesktop) {
    return (
      <Dialog isOpen={!!member} title={title} onClose={onClose}>
        {content}
      </Dialog>
    );
  }

  return (
    <Drawer
      hideCloseButton
      isOpen={!!member}
      placement="bottom"
      onClose={onClose}
    >
      <DrawerContent className="max-h-[92dvh] rounded-t-3xl bg-content1">
        <DrawerBody className="overflow-y-auto px-4 py-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">{title}</h2>
            <button
              className="rounded-xl p-1.5 text-default-500 hover:bg-default-100 transition"
              type="button"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
          {content}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

function InvitePanel({
  isOpen,
  onClose,
  saving,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  saving: boolean;
  onSave: (
    data: CreateTeamMemberPayload | UpdateTeamMemberPayload,
  ) => Promise<void>;
}) {
  const isDesktop = useIsDesktop();

  const form = (
    <MemberForm
      mode="create"
      saving={saving}
      onCancel={onClose}
      onSave={onSave}
    />
  );

  if (isDesktop) {
    return (
      <Dialog isOpen={isOpen} title="Invitar miembro" onClose={onClose}>
        {form}
      </Dialog>
    );
  }

  return (
    <Drawer
      hideCloseButton
      isOpen={isOpen}
      placement="bottom"
      onClose={onClose}
    >
      <DrawerContent className="max-h-[92dvh] rounded-t-3xl bg-content1">
        <DrawerBody className="overflow-y-auto px-4 py-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Invitar miembro
            </h2>
            <button
              className="rounded-xl p-1.5 text-default-500 hover:bg-default-100 transition"
              type="button"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
          {form}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

export default function TeamPage() {
  const { user } = useAuth();
  const { can } = usePermissions();
  const {
    members,
    loading,
    createMember,
    isCreating,
    updateMember,
    isUpdating,
    deactivateMember,
    isDeactivating,
  } = useTeam();
  const { showToast } = useAppToast();

  const navigate = useNavigate();
  const { hasFeature } = usePlanFeatures();
  // The profile needs the multi_location complement; without it the list keeps editing in place.
  const canOpenProfile = hasFeature("multi_location");

  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<TeamMember | null>(null);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>("edit");

  const active = useMemo(() => members.filter((m) => m.isActive), [members]);
  const inactive = useMemo(() => members.filter((m) => !m.isActive), [members]);

  // Only sucursal sellers have a profile (commissions); other roles keep editing in place.
  const openMember = (m: TeamMember) => {
    if (canOpenProfile && m.role === "sucursal") {
      navigate(`/team/${m._id}`);

      return;
    }
    setSelected(m);
    setDrawerMode("edit");
  };

  const closeDrawer = () => setSelected(null);

  const handleCreate = async (
    data: CreateTeamMemberPayload | UpdateTeamMemberPayload,
  ) => {
    try {
      await createMember(data as CreateTeamMemberPayload);
      showToast({ variant: "success", message: "Miembro creado" });
      setCreateOpen(false);
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "Error al crear miembro"),
      });
    }
  };

  const handleEdit = async (data: UpdateTeamMemberPayload) => {
    if (!selected) return;
    try {
      await updateMember({ id: selected._id, data });
      showToast({ variant: "success", message: "Miembro actualizado" });
      closeDrawer();
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "Error al actualizar"),
      });
    }
  };

  const handleDeactivate = async () => {
    if (!selected) return;
    try {
      await deactivateMember(selected._id);
      showToast({ variant: "success", message: "Usuario desactivado" });
      closeDrawer();
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(err, "Error al desactivar"),
      });
    }
  };

  return (
    <div className="h-full">
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 lg:max-w-3xl lg:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Equipo</h1>
            <p className="text-xs text-default-400">
              {active.length} miembro{active.length !== 1 ? "s" : ""} activo
              {active.length !== 1 ? "s" : ""}
            </p>
          </div>
          {can.manageTeam && (
            <button
              className="flex items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              type="button"
              onClick={() => setCreateOpen(true)}
            >
              <Plus size={16} />
              Invitar
            </button>
          )}
        </div>

        {loading ? (
          <TeamSkeleton />
        ) : (
          <>
            <div className="space-y-2">
              {active.map((m) => (
                <MemberCard
                  key={m._id}
                  canManage={can.manageTeam && m._id !== user?._id}
                  isSelf={m._id === user?._id}
                  member={m}
                  onClick={() => openMember(m)}
                />
              ))}
            </div>

            {inactive.length > 0 && (
              <div>
                <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-widest text-default-400">
                  Inactivos
                </p>
                <div className="space-y-2">
                  {inactive.map((m) => (
                    <MemberCard
                      key={m._id}
                      canManage={can.manageTeam}
                      isSelf={false}
                      member={m}
                      onClick={() => openMember(m)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <InvitePanel
          isOpen={createOpen}
          saving={isCreating}
          onClose={() => setCreateOpen(false)}
          onSave={handleCreate}
        />

        <MemberPanel
          deactivating={isDeactivating}
          drawerMode={drawerMode}
          member={selected}
          saving={isUpdating}
          onClose={closeDrawer}
          onDeactivate={handleDeactivate}
          onSaveEdit={handleEdit}
          onSetMode={setDrawerMode}
        />
      </div>
    </div>
  );
}
