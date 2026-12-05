import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { useCurrentClosing } from "@features/cash-closing/hooks/useCashClosing";

interface CashClosedBannerProps {
  // Sucursal users cannot open the cash register, so they only see the warning.
  canOpen: boolean;
  className?: string;
}

export default function CashClosedBanner({
  canOpen,
  className = "",
}: CashClosedBannerProps) {
  const { hasOpenClosing, loading } = useCurrentClosing();

  if (loading || hasOpenClosing) return null;

  return (
    <div
      className={`mx-6 mt-3 flex items-center gap-2 rounded-xl border border-danger/20 bg-danger/10 px-4 py-2.5 text-xs font-semibold text-danger ${className}`}
      role="alert"
    >
      <Lock size={14} />
      <span>La caja está cerrada: no se pueden registrar ventas.</span>
      {canOpen && (
        <Link className="ml-auto underline" to="/cash-closing">
          Abrir caja
        </Link>
      )}
    </div>
  );
}
