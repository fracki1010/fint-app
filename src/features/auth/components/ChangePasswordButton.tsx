import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import api from "@shared/api/axios";
import { useAppToast } from "@features/notifications/components/AppToast";
import { getErrorMessage } from "@shared/utils/errors";

type ChangePasswordButtonProps = {
  email?: string;
  className: string;
  label?: string;
};

// Sends the logged-in user a one-time link by email to choose a new password.
export default function ChangePasswordButton({
  email,
  className,
  label,
}: ChangePasswordButtonProps) {
  const { showToast } = useAppToast();
  const [submitting, setSubmitting] = useState(false);

  const handleClick = async () => {
    if (!email || submitting) return;
    setSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email });
      showToast({
        variant: "success",
        message: "Te enviamos un mail para cambiar tu contraseña.",
      });
    } catch (err) {
      showToast({
        variant: "error",
        message: getErrorMessage(
          err,
          "No pudimos enviar el mail. Intentá de nuevo.",
        ),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <button
      className={className}
      disabled={!email || submitting}
      title="Cambiar contraseña"
      type="button"
      onClick={handleClick}
    >
      {submitting ? (
        <Loader2 className="animate-spin" size={13} />
      ) : (
        <Lock size={13} />
      )}
      {label && <span>{label}</span>}
    </button>
  );
}
