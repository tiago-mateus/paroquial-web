import { http, passthrough } from "msw";
import { setupWorker } from "msw/browser";
import { integratedTenant } from "../shared/launchMode";
import { isLaunchMockRequest } from "../shared/lib/needsLaunchMocks";
import { dataHandlers } from "./handlers/dataHandlers";

// A worker remains active when navigating from the demo to a real parish.
export const worker = setupWorker(http.all("/api/v1/*", ({ request }) => {
  if (!isLaunchMockRequest(new URL(request.url).pathname, integratedTenant)) return passthrough();
}), ...dataHandlers);
