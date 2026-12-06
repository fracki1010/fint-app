import { useAuth } from "@features/auth/hooks/useAuth";
import { usePermissions } from "@features/auth/hooks/usePermissions";
import ChangePasswordButton from "@features/auth/components/ChangePasswordButton";

export default function ProfilePage() {
  const { user } = useAuth();
  const { roleLabel } = usePermissions();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-6 py-8 lg:max-w-2xl">
      <header>
        <p className="section-kicker">Cuenta</p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.03em] text-foreground">
          Mi perfil
        </h1>
      </header>

      <section className="app-panel rounded-[24px] p-5">
        <dl className="grid gap-4 text-sm">
          <div>
            <dt className="text-default-500">Nombre</dt>
            <dd className="font-medium text-foreground">
              {user?.fullName || "Usuario"}
            </dd>
          </div>
          <div>
            <dt className="text-default-500">Email</dt>
            <dd className="font-medium text-foreground">
              {user?.email || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-default-500">Rol</dt>
            <dd className="font-medium text-foreground">{roleLabel}</dd>
          </div>
        </dl>

        <div className="mt-6">
          <ChangePasswordButton
            className="inline-flex items-center gap-2 rounded-full bg-default/10 px-4 py-2 text-sm font-medium text-default-600 transition hover:bg-default/20"
            email={user?.email}
            label="Cambiar contraseña"
          />
          <p className="mt-2 text-xs text-default-500">
            Te enviamos un link por email para elegir una contraseña nueva.
          </p>
        </div>
      </section>
    </div>
  );
}
