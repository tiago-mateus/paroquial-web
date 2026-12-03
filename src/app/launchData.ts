import { freemiumEnabled, demoMode, integratedParishContent, integratedTenant, launchMode, localAdminAccess } from "../shared/launchMode";
import { needsLaunchMocks } from "../shared/lib/needsLaunchMocks";

let workerReady: Promise<void> | undefined;

function startMocks() {
  workerReady ??= (launchMode ? import("../mocks/launchBrowser") : import("../mocks/browser")).then(async ({ worker }) => {
    await worker.start({ onUnhandledRequest: "bypass", quiet: launchMode });
  }).catch((error: unknown) => {
    console.error("Não foi possível inicializar os dados de demonstração.", error);
  });
  return workerReady;
}

export function startDemoData() {
  return demoMode ? startMocks() : undefined;
}

export function prepareLaunchData(tenant: string) {
  return !freemiumEnabled && launchMode && !localAdminAccess && needsLaunchMocks(tenant, integratedTenant, integratedParishContent)
    ? startMocks()
    : undefined;
}
