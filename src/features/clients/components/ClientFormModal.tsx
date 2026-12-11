import { useEffect, useRef, useState } from "react";
import {
  Building2,
  CreditCard,
  Hash,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Users,
  X,
} from "lucide-react";
import { Drawer, DrawerBody, DrawerContent } from "@heroui/drawer";
import { PriceTier } from "@shared/types";
import { usePlanFeatures } from "@shared/hooks/usePlanFeatures";

import { Button } from "./Button";
import { Input } from "./Input";
import { ClientPriceListSelector } from "./ClientPriceListSelector";
import { IVA_CONDITIONS } from "../constants/ivaConditions";

// ── Types & Constants ────────────────────────────────────────────────────

export type ClientFormState = {
  name: string;
  email: string;
  phone: string;
  taxId: string;
  ivaCondition: string;
  address: string;
  fiscalAddress: string;
  company: string;
  notes: string;
  debt: string;
  creditLimit: string;
  priceList: PriceTier;
};

export const emptyForm: ClientFormState = {
  name: "",
  email: "",
  phone: "",
  taxId: "",
  ivaCondition: "",
  address: "",
  fiscalAddress: "",
  company: "",
  notes: "",
  debt: "0",
  creditLimit: "0",
  priceList: "retail",
};

// ── Component ────────────────────────────────────────────────────────────

export function ClientFormModal({
  mode,
  isDesktop,
  formData,
  onChange,
  onClose,
  onSubmit,
  submitting,
  tierConfig,
}: {
  mode: "create" | "edit";
  isDesktop: boolean;
  formData: ClientFormState;
  onChange: (field: keyof ClientFormState, value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  submitting: boolean;
  tierConfig?: Record<PriceTier, { name: string; enabled: boolean }>;
}) {
  const formScrollRef = useRef<HTMLDivElement | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ClientFormState, string>>
  >({});
  const { hasFeature } = usePlanFeatures();

  useEffect(() => {
    if (isDesktop) return;
    const container = formScrollRef.current;

    if (!container) return;
    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;

      if (!target) return;
      window.setTimeout(() => {
        target.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 120);
    };

    container.addEventListener("focusin", handleFocusIn);

    return () => container.removeEventListener("focusin", handleFocusIn);
  }, [isDesktop]);

  useEffect(() => {
    if (isDesktop || typeof window === "undefined" || !window.visualViewport) {
      setKeyboardInset(0);

      return;
    }
    const viewport = window.visualViewport;
    const update = () =>
      setKeyboardInset(
        Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop),
      );

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);

    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [isDesktop]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof ClientFormState, string>> = {};

    if (!formData.name.trim()) newErrors.name = "El nombre es obligatorio";
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Email inválido";
    }
    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onSubmit();
    }
  };

  const formLayout = (
    <div
      aria-labelledby="client-form-title"
      aria-modal="true"
      className="flex h-full flex-col overflow-x-hidden p-6"
      role="dialog"
      style={{
        paddingBottom: `calc(max(env(safe-area-inset-bottom), 1rem) + ${keyboardInset}px)`,
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="section-kicker">
            {mode === "create" ? "Alta de Cliente" : "Edición"}
          </p>
          <h2
            className="mt-2 text-2xl font-bold tracking-tight text-foreground"
            id="client-form-title"
          >
            {mode === "create" ? "Nuevo cliente" : "Editar cliente"}
          </h2>
        </div>
        <button
          aria-label="Cerrar formulario"
          className="app-panel-soft flex h-10 w-10 items-center justify-center rounded-2xl text-default-500 transition-colors hover:text-foreground"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>

      <div
        ref={formScrollRef}
        className="mt-6 grid flex-1 gap-5 overflow-y-auto pr-1"
        style={{ paddingBottom: `calc(0.75rem + ${keyboardInset}px)` }}
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            required
            error={errors.name}
            icon={Users}
            label="Nombre"
            placeholder="Nombre completo"
            value={formData.name}
            onChange={(v) => onChange("name", v)}
          />
          {hasFeature("accounting") && (
            <Input
              icon={Building2}
              label="Empresa"
              placeholder="Nombre de la empresa"
              value={formData.company}
              onChange={(v) => onChange("company", v)}
            />
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            error={errors.phone}
            icon={Phone}
            label="Teléfono (opcional)"
            placeholder="+54 11 1234 5678"
            type="tel"
            value={formData.phone}
            onChange={(v) => onChange("phone", v)}
          />
          <Input
            error={errors.taxId}
            icon={Hash}
            label="CUIT / DNI (opcional)"
            placeholder="Solo si vas a facturarle"
            value={formData.taxId}
            onChange={(v) => onChange("taxId", v)}
          />
        </div>

        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-default-500">
            Condición de IVA (opcional)
          </span>
          <select
            className="corp-input w-full rounded-2xl px-4 py-3 text-sm text-foreground"
            value={formData.ivaCondition}
            onChange={(e) => onChange("ivaCondition", e.target.value)}
          >
            <option value="">Sin definir</option>
            {IVA_CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {condition}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-default-500">
            Hace falta junto con el CUIT/DNI solo para emitir factura.
          </span>
        </label>

        <Input
          error={errors.email}
          icon={Mail}
          label="Email"
          placeholder="cliente@empresa.com"
          type="email"
          value={formData.email}
          onChange={(v) => onChange("email", v)}
        />

        <Input
          icon={MapPin}
          label="Dirección comercial"
          placeholder="Calle, número, ciudad"
          value={formData.address}
          onChange={(v) => onChange("address", v)}
        />

        {hasFeature("accounting") && (
          <Input
            icon={MapPin}
            label="Dirección fiscal"
            placeholder="Dirección fiscal completa"
            value={formData.fiscalAddress}
            onChange={(v) => onChange("fiscalAddress", v)}
          />
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input
            label="Deuda inicial"
            type="number"
            value={formData.debt}
            onChange={(v) => onChange("debt", v)}
          />
          <Input
            icon={CreditCard}
            label="Límite de crédito"
            placeholder="0 = Sin límite"
            type="number"
            value={formData.creditLimit}
            onChange={(v) => onChange("creditLimit", v)}
          />
        </div>

        <ClientPriceListSelector
          tierConfig={tierConfig}
          value={formData.priceList}
          onChange={(tier) => onChange("priceList", tier)}
        />

        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-default-500">
            Notas
          </span>
          <textarea
            className="corp-input min-h-28 w-full resize-none px-4 py-3 text-sm"
            placeholder="Información adicional sobre el cliente..."
            value={formData.notes}
            onChange={(e) => onChange("notes", e.target.value)}
          />
        </label>
      </div>

      <div className="mt-6 flex shrink-0 gap-3 border-t border-divider/70 pt-4">
        <Button className="flex-1" variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          className="flex-1"
          disabled={submitting}
          variant="primary"
          onClick={handleSubmit}
        >
          {submitting && <Loader2 className="animate-spin" size={18} />}
          {mode === "create" ? "Crear cliente" : "Guardar cambios"}
        </Button>
      </div>
    </div>
  );

  if (!isDesktop) {
    return (
      <div
        className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-sm"
        role="presentation"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className="h-[100dvh] w-screen overflow-hidden bg-background">
          {formLayout}
        </div>
      </div>
    );
  }

  return (
    <Drawer
      hideCloseButton
      isOpen
      backdrop="opaque"
      placement="right"
      scrollBehavior="inside"
      size="xl"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className="h-[100dvh] w-full max-w-xl overflow-x-hidden rounded-none bg-content1 safe-bottom">
        <DrawerBody className="p-0">{formLayout}</DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
