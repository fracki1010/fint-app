import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@heroui/modal";

interface OpenClosingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: (data: { notes?: string; initialCash?: number }) => void;
  isOpening: boolean;
}

export function OpenClosingModal({
  isOpen,
  onClose,
  onOpen,
  isOpening,
}: OpenClosingModalProps) {
  const [notes, setNotes] = useState("");
  const [initialCash, setInitialCash] = useState(0);

  const handleSubmit = () => {
    onOpen({
      notes: notes.trim() || undefined,
      initialCash: initialCash || undefined,
    });
    setNotes("");
    setInitialCash(0);
  };

  const handleClose = () => {
    setNotes("");
    setInitialCash(0);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} size="md" onClose={handleClose}>
      <ModalContent>
        <ModalHeader className="flex items-center gap-2">
          <Plus className="w-5 h-5 text-blue-500" />
          Abrir Cierre de Caja
        </ModalHeader>
        <ModalBody>
          <p className="text-sm text-gray-600 mb-4">
            Abre un nuevo período de caja. Se contarán todas las ventas desde
            este momento hasta que cierres.
          </p>
          <div className="space-y-4">
            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-1"
                htmlFor="open-closing-modal-58"
              >
                Efectivo inicial ($)
              </label>
              <Input
                disabled={isOpening}
                id="open-closing-modal-58"
                name="initialCash"
                placeholder="0.00"
                type="number"
                value={String(initialCash)}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setInitialCash(Number(e.target.value))
                }
              />
            </div>
            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-1"
                htmlFor="open-closing-modal-73"
              >
                Notas (opcional)
              </label>
              <Input
                disabled={isOpening}
                id="open-closing-modal-73"
                placeholder="Ej: Turno mañana, feriado, etc."
                value={notes}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setNotes(e.target.value)
                }
              />
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button disabled={isOpening} variant="flat" onClick={handleClose}>
            <X className="w-4 h-4 mr-2" />
            Cancelar
          </Button>
          <Button color="primary" disabled={isOpening} onClick={handleSubmit}>
            {isOpening ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Abriendo...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Abrir Caja
              </>
            )}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
