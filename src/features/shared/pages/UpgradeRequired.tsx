import { useNavigate } from "react-router-dom";
import { Lock, ArrowLeft, Zap, Check } from "lucide-react";
import { Feature } from "@shared/hooks/usePlanFeatures";
import { COMPLEMENTS } from "@shared/config/complementConfig";

const FEATURE_LABELS: Record<Feature, string> = {
  financial_center: "Centro Financiero",
  recipes: "Recetas / Producción",
  bill_of_materials: "Lista de Materiales / Producción",
  advanced_reports: "Reportes Avanzados",
  api_access: "Acceso a API",
  supplier_account: "Cta. Corriente Proveedores",
  client_account: "Cta. Corriente Clientes",
  team_management: "Gestión de Equipo",
  unlimited_products: "Productos Ilimitados",
  unlimited_orders: "Ventas Ilimitadas",
  banking: "Bancos",
  accounting: "Contabilidad / Libros IVA",
  cost_centers: "Centros de Costo",
  cash_management: "Caja",
  quotes: "Presupuestos",
  whatsapp: "Asistente por WhatsApp",
  bank_reconciliation: "Conciliación Bancaria Avanzada",
  multi_location: "Múltiples Lugares",
  combos: "Combos",
};

/**
 * Map features to the complement ID that provides them.
 * Some features are part of the app base and don't need a complement.
 */
const FEATURE_TO_COMPLEMENT: Partial<Record<Feature, string>> = {
  financial_center: "financiero",
  recipes: "produccion",
  bill_of_materials: "bom",
  advanced_reports: "reportes",
  api_access: "api",
  team_management: "team_10",
  unlimited_products: "expansion",
  unlimited_orders: "expansion",
  supplier_account: "proveedores",
  quotes: "presupuestos",
  banking: "bancos",
  accounting: "contabilidad",
  cost_centers: "centros_costo",
  bank_reconciliation: "conciliacion",
  whatsapp: "whatsapp",
  multi_location: "multi_location",
  combos: "combos",
};

interface UpgradeRequiredProps {
  feature: Feature;
}

export default function UpgradeRequired({ feature }: UpgradeRequiredProps) {
  const navigate = useNavigate();

  const complementId = FEATURE_TO_COMPLEMENT[feature];
  const complement = complementId ? COMPLEMENTS[complementId] : undefined;
  const complementName = complement?.name;
  // What the user gets: the complement's own features, or just this feature when it is in the base.
  const includedFeatures = complement
    ? (complement.features as Feature[])
    : [feature];

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md text-center">
        {/* Icon */}
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-default-100">
          <Lock className="text-default-400" size={36} />
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-foreground">
          Función no disponible
        </h1>
        <p className="mt-2 text-sm text-default-500">
          {complementName
            ? `Esta función viene con el complemento ${complementName}.`
            : `${FEATURE_LABELS[feature] || feature} no está activa en tu empresa.`}
        </p>

        {/* Complement CTA */}
        {complementName ? (
          <div className="mt-4 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary/70">
              Disponible con
            </p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15">
                <Zap className="text-primary" size={16} />
              </div>
              <p className="text-lg font-bold text-primary">{complementName}</p>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary/70">
              Disponible en la app base
            </p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15">
                <Zap className="text-primary" size={16} />
              </div>
              <p className="text-lg font-bold text-primary">App base</p>
            </div>
          </div>
        )}

        {/* Benefits */}
        <div className="mt-6 space-y-2 text-left">
          <p className="px-1 text-xs font-bold uppercase tracking-wider text-default-400">
            Qué incluye
          </p>
          <div className="space-y-2">
            {includedFeatures.map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl bg-default-50/50 px-3 py-2"
              >
                <Check className="shrink-0 text-success" size={14} />
                <span className="text-sm text-default-600">
                  {FEATURE_LABELS[item] ?? item}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3">
          <button
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary font-bold text-white transition hover:bg-primary/90"
            onClick={() => navigate("/admin/company")}
          >
            <Zap size={18} />
            {complementName ? `Activar ${complementName}` : "Ver complementos"}
          </button>
          <button
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-default-200 font-semibold text-default-500 transition hover:bg-default-50"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={16} />
            Volver
          </button>
        </div>
      </div>
    </div>
  );
}
