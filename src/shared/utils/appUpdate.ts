/**
 * Forces the app to load its latest build: unregisters the service worker,
 * drops its caches, and reloads. Used when the installed PWA keeps serving
 * an old bundle that the autoUpdate flow did not replace.
 */
export async function forceAppUpdate(): Promise<void> {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));
  }

  if ("caches" in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }

  window.location.reload();
}
