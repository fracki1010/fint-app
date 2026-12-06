import ChangePasswordButton from "@features/auth/components/ChangePasswordButton";
import { useAuth } from "@features/auth/hooks/useAuth";

export default function AccountSecuritySection() {
  const { user } = useAuth();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-default-200/70 bg-content1/60 p-4">
        <p className="text-sm font-semibold text-foreground">Tu cuenta</p>
        <p className="mt-1 text-xs text-default-500">{user?.email || "—"}</p>
      </div>

      <div className="rounded-2xl border border-default-200/70 bg-content1/60 p-4">
        <p className="text-sm font-semibold text-foreground">Contraseña</p>
        <p className="mt-1 text-xs text-default-500">
          Te enviamos un link por email para elegir una contraseña nueva.
        </p>
        <div className="mt-4">
          <ChangePasswordButton
            className="inline-flex items-center gap-2 rounded-full bg-default/10 px-4 py-2 text-sm font-medium text-default-600 transition hover:bg-default/20"
            email={user?.email}
            label="Cambiar contraseña"
          />
        </div>
      </div>
    </div>
  );
}
