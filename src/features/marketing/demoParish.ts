import { integratedTenant, launchMode } from "../../shared/launchMode";
import { publicParishPath, type PublicParishPage } from "../../shared/lib/publicParishRoutes";

// The local launch fixture is available without a connected parish tenant.
export const illustrativeDemo = import.meta.env.DEV && launchMode && !integratedTenant;

export function demoParishPath(page: PublicParishPage) {
  const path = publicParishPath(page, illustrativeDemo ? "sao-jose" : "paroquiaitaitinga");
  return illustrativeDemo || page === "calendar" ? `${path}?origem=demonstracao` : path;
}
