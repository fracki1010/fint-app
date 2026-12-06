import { registerSW } from "virtual:pwa-register";

// Registered once at module load. With registerType "prompt" the new service
// worker waits until updateSW(true) is called, so the user decides when to reload.
export const updateSW = registerSW({
  immediate: true,
  onNeedRefresh: () => window.dispatchEvent(new Event("app:update-available")),
});

export type UpdateCheckResult = "available" | "up-to-date" | "unsupported";

// Resolves once the worker has finished installing (or was already installed/redundant).
function waitUntilSettled(worker: ServiceWorker): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      if (worker.state === "installed" || worker.state === "redundant") {
        worker.removeEventListener("statechange", done);
        resolve();
      }
    };

    worker.addEventListener("statechange", done);
    done();
  });
}

// Rejects if a stalled install would otherwise keep the caller waiting forever.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(
      () => reject(new Error("update check timed out")),
      ms,
    );
  });

  return Promise.race([promise, timeout]).finally(() =>
    window.clearTimeout(timer),
  );
}

// Asks the browser to look for a new service worker right now, instead of waiting for its own schedule.
export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  if (!("serviceWorker" in navigator)) return "unsupported";

  const registration = await navigator.serviceWorker.getRegistration();

  if (!registration) return "unsupported";

  await withTimeout(registration.update(), 15_000);

  if (registration.installing) {
    await withTimeout(waitUntilSettled(registration.installing), 15_000);
  }

  if (registration.waiting) {
    window.dispatchEvent(new Event("app:update-available"));

    return "available";
  }

  return "up-to-date";
}
