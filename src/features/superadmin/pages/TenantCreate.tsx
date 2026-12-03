import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, ArrowLeft, Loader2, Check, Copy } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@shared/api/axios";
import { useAppToast } from "@features/notifications/components/AppToast";
import SuperAdminLayout from "@features/superadmin/components/SuperAdminLayout";

const fmtArs = (n: number) => "$ " + n.toLocaleString("es-AR");

const plans = [
  {
    id: "app_base",
    name: "Edición estándar",
    price: 8000,
    description: "Base operativa para todo negocio",
    features: [
      "1 usuario",
      "200 productos",
      "500 ventas/mes",
      "Soporte email",
      "Cta. cte. clientes/proveedores",
      "Presupuestos",
      "Conciliación bancaria",
    ],
  },
];

export default function TenantCreate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useAppToast();

  const [formData, setFormData] = useState({
    businessName: "",
    adminEmail: "",
    adminName: "",
    adminPhone: "",
    plan: "app_base",
    complements: [] as string[],
    passwordType: "auto",
    customPassword: "",
    sendWelcomeEmail: false,
    supportEmail: "",
    notes: "",
  });

  const [showCredentials, setShowCredentials] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    email: string;
    tempPassword?: string;
  } | null>(null);

  const createTenantMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await api.post("/superadmin/tenants", {
        businessName: data.businessName,
        adminEmail: data.adminEmail,
        adminName: data.adminName,
        adminPhone: data.adminPhone,
        plan: data.plan,
        complements: data.complements,
        passwordType: data.passwordType,
        customPassword:
          data.passwordType === "custom" ? data.customPassword : undefined,
        sendWelcomeEmail: data.sendWelcomeEmail,
        supportEmail: data.supportEmail || undefined,
        notes: data.notes,
      });

      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["superadmin", "tenants"] });
      queryClient.invalidateQueries({ queryKey: ["superadmin", "analytics"] });
      setCreatedCredentials(data.credentials);
      setShowCredentials(true);
      showToast({ variant: "success", message: "Tenant creado exitosamente" });
    },
    onError: (error: any) => {
      showToast({
        variant: "error",
        message: error.response?.data?.message || "Error al crear tenant",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTenantMutation.mutate(formData);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast({ variant: "success", message: "Copiado al portapapeles" });
  };

  if (showCredentials && createdCredentials) {
    return (
      <SuperAdminLayout>
        <div className="mx-auto max-w-lg">
          <div className="rounded-2xl border border-success/20 bg-success/5 p-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <Check className="text-success" size={32} />
            </div>
            <h2 className="text-xl font-bold text-foreground">
              ¡Tenant Creado!
            </h2>
            <p className="mt-2 text-sm text-default-400">
              El tenant ha sido creado exitosamente. Guarda estas credenciales:
            </p>

            <div className="mt-6 space-y-3 rounded-xl border border-divider bg-content1 p-4 text-left">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-default-500">
                  Email
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="text-sm font-mono text-foreground">
                    {createdCredentials.email}
                  </p>
                  <button
                    className="text-default-400 hover:text-foreground"
                    onClick={() => copyToClipboard(createdCredentials.email)}
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
              {createdCredentials.tempPassword && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-default-500">
                    Contraseña Temporal
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="text-sm font-mono text-foreground">
                      {createdCredentials.tempPassword}
                    </p>
                    <button
                      className="text-default-400 hover:text-foreground"
                      onClick={() =>
                        copyToClipboard(createdCredentials.tempPassword!)
                      }
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90"
                onClick={() => {
                  setShowCredentials(false);
                  setCreatedCredentials(null);
                  setFormData({
                    businessName: "",
                    adminEmail: "",
                    adminName: "",
                    adminPhone: "",
                    plan: "app_base",
                    complements: [],
                    passwordType: "auto",
                    customPassword: "",
                    sendWelcomeEmail: false,
                    supportEmail: "",
                    notes: "",
                  });
                }}
              >
                Crear Otro
              </button>
              <button
                className="flex-1 rounded-xl border border-divider bg-content2 py-3 text-sm font-bold text-foreground transition hover:bg-content3"
                onClick={() => navigate("/superadmin/tenants")}
              >
                Ver Lista
              </button>
            </div>
          </div>
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-6 flex items-center gap-4">
          <button
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-divider bg-content1 text-default-400 transition hover:text-foreground"
            onClick={() => navigate("/superadmin/tenants")}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Nuevo Tenant</h1>
            <p className="text-sm text-default-400">
              Crea una nueva cuenta de cliente
            </p>
          </div>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* Business Info */}
          <div className="rounded-2xl border border-divider bg-content1 p-6">
            <h2 className="text-lg font-bold text-foreground">
              Información del Negocio
            </h2>
            <div className="mt-4 grid gap-4">
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-default-500"
                  htmlFor="tenant-create-215"
                >
                  Nombre del Negocio *
                </label>
                <input
                  required
                  className="w-full rounded-xl border border-divider bg-background px-4 py-3 text-sm text-foreground placeholder:text-default-500 focus:border-primary focus:outline-none"
                  id="tenant-create-215"
                  placeholder="Ej: Kiosco El Barato"
                  type="text"
                  value={formData.businessName}
                  onChange={(e) =>
                    setFormData({ ...formData, businessName: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Admin Info */}
          <div className="rounded-2xl border border-divider bg-content1 p-6">
            <h2 className="text-lg font-bold text-foreground">Administrador</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-default-500"
                  htmlFor="tenant-create-237"
                >
                  Nombre Completo *
                </label>
                <input
                  required
                  className="w-full rounded-xl border border-divider bg-background px-4 py-3 text-sm text-foreground placeholder:text-default-500 focus:border-primary focus:outline-none"
                  id="tenant-create-237"
                  placeholder="Juan Pérez"
                  type="text"
                  value={formData.adminName}
                  onChange={(e) =>
                    setFormData({ ...formData, adminName: e.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-default-500"
                  htmlFor="tenant-create-252"
                >
                  Email *
                </label>
                <input
                  required
                  className="w-full rounded-xl border border-divider bg-background px-4 py-3 text-sm text-foreground placeholder:text-default-500 focus:border-primary focus:outline-none"
                  id="tenant-create-252"
                  placeholder="admin@negocio.com"
                  type="email"
                  value={formData.adminEmail}
                  onChange={(e) =>
                    setFormData({ ...formData, adminEmail: e.target.value })
                  }
                />
              </div>
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-default-500"
                  htmlFor="tenant-create-267"
                >
                  Teléfono
                </label>
                <input
                  className="w-full rounded-xl border border-divider bg-background px-4 py-3 text-sm text-foreground placeholder:text-default-500 focus:border-primary focus:outline-none"
                  id="tenant-create-267"
                  placeholder="+5491123456789"
                  type="tel"
                  value={formData.adminPhone}
                  onChange={(e) =>
                    setFormData({ ...formData, adminPhone: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Plan Selection */}
          <div className="rounded-2xl border border-divider bg-content1 p-6">
            <h2 className="text-lg font-bold text-foreground">Plan</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-1">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  className={`rounded-xl border p-4 text-left transition ${
                    formData.plan === plan.id
                      ? "border-primary bg-primary/10"
                      : "border-divider bg-content2 hover:border-primary/30"
                  }`}
                  type="button"
                  onClick={() => setFormData({ ...formData, plan: plan.id })}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">
                      {plan.name}
                    </span>
                    <span className="text-lg font-bold text-primary">
                      {fmtArs(plan.price)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-default-400">
                    {plan.description}
                  </p>
                  <ul className="mt-3 space-y-1">
                    {plan.features.map((feature, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-1.5 text-xs text-default-300"
                      >
                        <Check className="text-success" size={12} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </button>
              ))}
            </div>
          </div>

          {/* Password */}
          <div className="rounded-2xl border border-divider bg-content1 p-6">
            <h2 className="text-lg font-bold text-foreground">Contraseña</h2>
            <div className="mt-4 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                <button
                  className={`flex-1 rounded-xl border p-3 text-center transition ${
                    formData.passwordType === "auto"
                      ? "border-primary bg-primary/10"
                      : "border-divider bg-content2"
                  }`}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, passwordType: "auto" })
                  }
                >
                  <p className="text-sm font-semibold text-foreground">
                    Auto-generar
                  </p>
                  <p className="text-xs text-default-400">
                    Sistema crea contraseña segura
                  </p>
                </button>
                <button
                  className={`flex-1 rounded-xl border p-3 text-center transition ${
                    formData.passwordType === "custom"
                      ? "border-primary bg-primary/10"
                      : "border-divider bg-content2"
                  }`}
                  type="button"
                  onClick={() =>
                    setFormData({ ...formData, passwordType: "custom" })
                  }
                >
                  <p className="text-sm font-semibold text-foreground">
                    Personalizada
                  </p>
                  <p className="text-xs text-default-400">
                    Vos definís la contraseña
                  </p>
                </button>
              </div>

              {formData.passwordType === "custom" && (
                <div>
                  <input
                    className="w-full rounded-xl border border-divider bg-background px-4 py-3 text-sm text-foreground placeholder:text-default-500 focus:border-primary focus:outline-none"
                    placeholder="Ingresa la contraseña"
                    type="text"
                    value={formData.customPassword}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        customPassword: e.target.value,
                      })
                    }
                  />
                </div>
              )}
            </div>
          </div>

          {/* Options */}
          <div className="rounded-2xl border border-divider bg-content1 p-6">
            <h2 className="text-lg font-bold text-foreground">Opciones</h2>
            <div className="mt-4 space-y-4">
              <label
                className="flex items-center gap-3"
                htmlFor="send-welcome-email"
              >
                <input
                  checked={formData.sendWelcomeEmail}
                  className="h-5 w-5 rounded border-divider bg-background text-primary focus:ring-primary"
                  id="send-welcome-email"
                  type="checkbox"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      sendWelcomeEmail: e.target.checked,
                    })
                  }
                />

                <span className="block text-sm font-semibold text-foreground">
                  Enviar email de bienvenida
                </span>
                <span className="block text-xs text-default-400">
                  El cliente recibirá un email con sus credenciales
                </span>
              </label>

              {formData.sendWelcomeEmail && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <label
                    className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-default-500"
                    htmlFor="tenant-create-415"
                  >
                    Email de Soporte (Remitente)
                  </label>
                  <input
                    className="w-full rounded-xl border border-divider bg-background px-4 py-3 text-sm text-foreground placeholder:text-default-500 focus:border-primary focus:outline-none"
                    id="tenant-create-415"
                    placeholder="soporte@mi-dominio.com"
                    type="email"
                    value={formData.supportEmail}
                    onChange={(e) =>
                      setFormData({ ...formData, supportEmail: e.target.value })
                    }
                  />
                  <p className="mt-1.5 text-xs text-default-400">
                    El email de bienvenida se enviará desde esta dirección. Si
                    lo dejás vacío, se usará el valor por defecto del sistema.
                  </p>
                </div>
              )}

              <div>
                <label
                  className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-default-500"
                  htmlFor="tenant-create-435"
                >
                  Notas Internas
                </label>
                <textarea
                  className="w-full rounded-xl border border-divider bg-background px-4 py-3 text-sm text-foreground placeholder:text-default-500 focus:border-primary focus:outline-none"
                  id="tenant-create-435"
                  placeholder="Notas para referencia interna..."
                  rows={3}
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              className="rounded-xl border border-divider bg-content2 px-6 py-3 text-sm font-bold text-foreground transition hover:bg-content3"
              type="button"
              onClick={() => navigate("/superadmin/tenants")}
            >
              Cancelar
            </button>
            <button
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
              disabled={createTenantMutation.isPending}
              type="submit"
            >
              {createTenantMutation.isPending ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Creando...
                </>
              ) : (
                <>
                  <Building2 size={18} />
                  Crear Tenant
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </SuperAdminLayout>
  );
}
