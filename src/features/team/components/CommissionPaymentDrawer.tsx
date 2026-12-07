import { useState } from "react";
import { Drawer, DrawerBody, DrawerContent } from "@heroui/drawer";
import { X } from "lucide-react";
import { formatCurrency } from "@shared/utils/currency";

interface CommissionPaymentDrawerProps {
  isOpen: boolean;
  balance: number;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: { amount: number; note?: string }) => Promise<void>;
}

// Registers a payment of the commission owed to a seller. The server also rejects amounts above the balance.
export function CommissionPaymentDrawer({
  isOpen,
  balance,
  saving,
  onClose,
  onSubmit,
}: CommissionPaymentDrawerProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const value = Number(amount);
  const exceedsBalance = value > balance;
  const canSubmit = balance > 0 && value >= 0.01 && !exceedsBalance && !saving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({ amount: value, note: note.trim() || undefined });
    setAmount("");
    setNote("");
  };

  const close = () => {
    setAmount("");
    setNote("");
    onClose();
  };

  return (
    <Drawer hideCloseButton isOpen={isOpen} placement="bottom" onClose={close}>
      <DrawerContent className="max-h-[92dvh] rounded-t-3xl bg-content1">
        <DrawerBody className="overflow-y-auto px-4 py-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Registrar pago
            </h2>
            <button
              aria-label="Cerrar"
              className="rounded-xl p-1.5 text-default-500 transition hover:bg-default-100"
              type="button"
              onClick={close}
            >
              <X size={18} />
            </button>
          </div>

          <p className="mb-4 text-sm text-default-500">
            Saldo pendiente:{" "}
            <span className="font-semibold text-foreground">
              {formatCurrency(balance)}
            </span>
          </p>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-default-500"
                htmlFor="commission-payment-amount"
              >
                Monto
              </label>
              <input
                required
                className="corp-input w-full"
                id="commission-payment-amount"
                max={balance}
                min={0.01}
                step="0.01"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              {exceedsBalance && (
                <p className="mt-1 text-xs text-danger">
                  El pago supera el saldo pendiente.
                </p>
              )}
            </div>
            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-default-500"
                htmlFor="commission-payment-note"
              >
                Nota (opcional)
              </label>
              <input
                className="corp-input w-full"
                id="commission-payment-note"
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <button
              className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
              disabled={!canSubmit}
              type="submit"
            >
              {saving ? "Registrando..." : "Registrar pago"}
            </button>
            {balance <= 0 && (
              <p className="text-center text-xs text-default-500">
                No hay saldo pendiente.
              </p>
            )}
          </form>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
