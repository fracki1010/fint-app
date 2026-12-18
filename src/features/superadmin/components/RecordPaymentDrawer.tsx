import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import api from "@shared/api/axios";
import { useAppToast } from "@features/notifications/components/AppToast";

interface RecordPaymentDrawerProps {
  tenantId: string;
  onClose: () => void;
}

const inputClass =
  "w-full rounded-xl border border-divider bg-content2 px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary";

// Records a payment received outside MercadoPago and extends the subscription.
export default function RecordPaymentDrawer({
  tenantId,
  onClose,
}: RecordPaymentDrawerProps) {
  const queryClient = useQueryClient();
  const { showToast } = useAppToast();
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState("1");
  const [note, setNote] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const numericAmount = Number(amount);
  const canSubmit = Number.isFinite(numericAmount) && numericAmount > 0;

  const recordMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(
        `/superadmin/tenants/${tenantId}/payments`,
        { amount: numericAmount, months: Number(months), note },
      );

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["superadmin", "tenant", tenantId],
      });
      queryClient.invalidateQueries({ queryKey: ["superadmin", "tenants"] });
      showToast({ variant: "success", message: "Pago registrado" });
      onClose();
    },
    onError: (error: any) => {
      showToast({
        variant: "error",
        message: error.response?.data?.message || "Error al registrar el pago",
      });
    },
  });

  return (
    <div
      aria-label="Registrar pago"
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
    >
      <button
        aria-label="Cerrar"
        className="absolute inset-0 bg-black/40"
        type="button"
        onClick={onClose}
      />
      <div className="relative flex h-full w-full flex-col bg-content1 shadow-2xl lg:max-w-md">
        <div className="flex items-center justify-between border-b border-divider px-5 py-4">
          <h2 className="text-base font-bold text-foreground">
            Registrar pago
          </h2>
          <button
            className="flex h-8 w-8 items-center justify-center rounded-xl text-default-400 transition hover:bg-content2 hover:text-foreground"
            type="button"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <form
          className="flex flex-1 flex-col gap-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) recordMutation.mutate();
          }}
        >
          <label className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-default-500">
              Monto recibido (ARS)
            </span>
            <input
              required
              min="0.01"
              step="0.01"
              type="number"
              className={inputClass}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-default-500">
              Meses que cubre
            </span>
            <select
              className={inputClass}
              value={months}
              onChange={(e) => setMonths(e.target.value)}
            >
              {[1, 3, 6, 12].map((m) => (
                <option key={m} value={m}>
                  {m} {m === 1 ? "mes" : "meses"}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-default-500">
              Nota (opcional)
            </span>
            <input
              className={inputClass}
              maxLength={200}
              placeholder="Ej: transferencia del 18/12"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <button
            className="mt-auto rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition disabled:opacity-50"
            disabled={!canSubmit || recordMutation.isPending}
            type="submit"
          >
            {recordMutation.isPending ? "Guardando..." : "Registrar pago"}
          </button>
        </form>
      </div>
    </div>
  );
}
