import { test as setup, expect } from "@playwright/test";

// Logs in once per role and stores the session so specs reuse it (storageState).
const ROLES = [
  { name: "admin", email: "E2E_ADMIN_EMAIL", password: "E2E_ADMIN_PASSWORD" },
  { name: "sucursal", email: "E2E_SUCURSAL_EMAIL", password: "E2E_SUCURSAL_PASSWORD" },
] as const;

for (const role of ROLES) {
  setup(`authenticate ${role.name}`, async ({ page }) => {
    const email = process.env[role.email];
    const password = process.env[role.password];

    if (!email || !password) {
      throw new Error(`Missing ${role.email} / ${role.password} in .env.test`);
    }

    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Contraseña").fill(password);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page).not.toHaveURL(/\/login/);
    await page.context().storageState({ path: `tests/e2e/.auth/${role.name}.json` });
  });
}
