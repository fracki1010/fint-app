import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import { Card, CardBody } from "@heroui/card";
import { Loader2, Mail } from "lucide-react";
import api from "@shared/api/axios";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = email.trim().length > 0 && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (requestError: unknown) {
      const message = (
        requestError as {
          response?: { data?: { error?: { message?: string } } };
        }
      )?.response?.data?.error?.message;

      setError(message ?? "No pudimos enviar el link. Intentá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background px-5 py-10">
      <div className="mx-auto w-full max-w-md">
        <Card className="app-panel rounded-[28px]">
          <CardBody className="gap-5 p-6">
            <div className="flex flex-col gap-2">
              <h1 className="text-xl font-semibold">Recuperá tu contraseña</h1>
              <p className="text-default-500">
                Te enviamos un link por email para elegir una nueva contraseña.
              </p>
            </div>

            {sent ? (
              <p className="text-default-600">
                Si el email está registrado, te enviamos un link para cambiar la
                contraseña. Revisá tu bandeja de entrada y spam.
              </p>
            ) : (
              <>
                <Input
                  autoComplete="email"
                  label="Email"
                  startContent={<Mail className="h-4 w-4 text-default-400" />}
                  type="email"
                  value={email}
                  variant="bordered"
                  onValueChange={setEmail}
                />

                {error && <p className="text-small text-danger">{error}</p>}

                <Button
                  fullWidth
                  color="primary"
                  isDisabled={!canSubmit}
                  startContent={
                    submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null
                  }
                  onPress={handleSubmit}
                >
                  {submitting ? "Enviando..." : "Enviar link"}
                </Button>
              </>
            )}

            <RouterLink
              className="text-center text-sm text-default-500 underline"
              to="/login"
            >
              Volver a iniciar sesión
            </RouterLink>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
