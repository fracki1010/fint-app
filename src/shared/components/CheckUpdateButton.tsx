import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { useAppToast } from "@features/notifications/components/AppToast";
import { checkForAppUpdate } from "@shared/pwa/appUpdate";

// Lets the user ask for a new version on demand. The "Actualizar" prompt
// (UpdatePrompt) shows up when a version is ready.
export default function CheckUpdateButton() {
  const { showToast } = useAppToast();
  const [checking, setChecking] = useState(false);

  const handleClick = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const result = await checkForAppUpdate();

      if (result === "available") {
        showToast({
          variant: "success",
          message: "Hay una versión nueva. Tocá Actualizar para cargarla.",
        });
      } else if (result === "up-to-date") {
        showToast({ variant: "info", message: "Ya tenés la última versión." });
      } else {
        showToast({
          variant: "error",
          message: "Este navegador no permite buscar actualizaciones.",
        });
      }
    } catch {
      showToast({
        variant: "error",
        message: "No pudimos buscar actualizaciones. Intentá de nuevo.",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <button
      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] text-default-400 hover:bg-default/10 hover:text-foreground transition"
      disabled={checking}
      type="button"
      onClick={handleClick}
    >
      {checking ? (
        <Loader2 className="animate-spin" size={12} />
      ) : (
        <RefreshCw size={12} />
      )}
      Buscar actualización
    </button>
  );
}
