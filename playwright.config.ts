import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

// Minimal .env.test loader (KEY=value lines, # comments). Keeps the test
// credentials out of the repo; the file itself is git-ignored.
function loadEnvTest(): void {
  const file = fileURLToPath(new URL("./.env.test", import.meta.url));

  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);

    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

loadEnvTest();

const baseURL = process.env.E2E_BASE_URL;

if (!baseURL) {
  throw new Error("E2E_BASE_URL is missing. Copy .env.test.example to .env.test.");
}

// Hard stop: the production hosting must never receive test writes.
const PRODUCTION_HOSTS = ["fint-guard.web.app", "fint-guard.firebaseapp.com"];

if (PRODUCTION_HOSTS.some((host) => new URL(baseURL).hostname.endsWith(host))) {
  throw new Error(`E2E_BASE_URL points to production (${baseURL}). Refusing to run.`);
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "e2e",
      testIgnore: /auth\.setup\.ts/,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],
});
