import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { updateSW } from "@shared/pwa/appUpdate";

export default function UpdatePrompt() {
  const [needRefresh, setNeedRefresh] = useState(false);

  useEffect(() => {
    const show = () => setNeedRefresh(true);

    window.addEventListener("app:update-available", show);

    return () => window.removeEventListener("app:update-available", show);
  }, []);

  if (!needRefresh) return null;

  return (
    <button
      className="fixed right-4 z-[90] flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-lg bottom-[calc(env(safe-area-inset-bottom)+96px)] sm:bottom-6"
      type="button"
      onClick={() => void updateSW(true)}
    >
      <RefreshCw size={14} />
      Actualizar
    </button>
  );
}
