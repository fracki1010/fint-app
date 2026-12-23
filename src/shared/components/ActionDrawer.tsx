import { useEffect, useId, useRef } from "react";
import { Loader2, X } from "lucide-react";

// Full-height drawer: a side panel on desktop, a full-screen sheet on phones.
export function ActionDrawer({
  title,
  busy,
  busyText,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  busyText: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus the panel once on open. Not tied to onClose: parents pass a new
  // callback on every render, which would pull focus away from the inputs.
  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      aria-labelledby={titleId}
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
    >
      <button
        aria-hidden="true"
        className="absolute inset-0 bg-black/40"
        tabIndex={-1}
        type="button"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className="relative flex h-full w-full flex-col bg-content1 shadow-2xl outline-none lg:max-w-md"
        tabIndex={-1}
      >
        <div className="flex items-center justify-between border-b border-divider px-5 py-4">
          <h2 id={titleId} className="text-base font-bold text-foreground">
            {title}
          </h2>
          <button
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-default-400 transition hover:bg-content2 hover:text-foreground"
            type="button"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {busy && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-content1/80"
            role="status"
          >
            <Loader2 className="animate-spin text-primary" size={32} />
            <p className="text-sm font-semibold text-foreground">{busyText}</p>
          </div>
        )}
      </div>
    </div>
  );
}
