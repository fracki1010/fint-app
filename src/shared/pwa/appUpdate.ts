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

// Asks the browser to look for a new service worker right now, instead of waiting for its own schedule.
export async function checkForAppUpdate(): Promise<UpdateCheckResult> {
  if (!("serviceWorker" in navigator)) return "unsupported";

  const registration = await navigator.serviceWorker.getRegistration();

  if (!registration) return "unsupported";

  await registration.update();

  if (registration.installing) {
    await waitUntilSettled(registration.installing);
  }

  if (registration.waiting) {
    window.dispatchEvent(new Event("app:update-available"));

    return "available";
  }

  return "up-to-date";
}
