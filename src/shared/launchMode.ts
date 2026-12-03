export const launchMode = import.meta.env.VITE_LAUNCH_MODE === "true"
  || (import.meta.env.MODE !== "test" && import.meta.env.VITE_LAUNCH_MODE !== "false");

export const freemiumEnabled = import.meta.env.VITE_FREEMIUM_ENABLED === "true";
export const demoMode = !freemiumEnabled && !launchMode && import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS === "true";
export const localAdminAccess = !freemiumEnabled && import.meta.env.DEV && import.meta.env.MODE !== "test";

export const integratedTenant = import.meta.env.VITE_PAROQUIAL_API_TENANT?.trim() ?? "";
export const integratedParishContent = {
  churches: import.meta.env.VITE_PAROQUIAL_API_CHURCHES === "true",
  highlights: import.meta.env.VITE_PAROQUIAL_API_HIGHLIGHTS === "true",
  events: import.meta.env.VITE_PAROQUIAL_API_EVENTS === "true",
};
