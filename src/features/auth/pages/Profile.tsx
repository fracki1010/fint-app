import { useAuth } from "@features/auth/hooks/useAuth";
import { usePermissions } from "@features/auth/hooks/usePermissions";
import AccountSecuritySection from "@features/settings/components/AccountSecuritySection";

export default function ProfilePage() {
  const { user } = useAuth();
  const { roleLabel } = usePermissions();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-6 py-8">
      <header>
        <p className="section-kicker">Cuenta</p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-foreground">
          Mi perfil
        </h1>
        <p className="mt-2 text-sm text-default-500">
          {user?.fullName || "Usuario"} · {roleLabel}
        </p>
      </header>

      <AccountSecuritySection />
    </div>
  );
}
