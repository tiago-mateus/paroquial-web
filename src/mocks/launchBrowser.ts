import { http, passthrough } from "msw";
import { setupWorker } from "msw/browser";
import { parishApiRoutes } from "../shared/api/parishApiRoutes";
import { integratedParishContent, integratedTenant } from "../shared/launchMode";
import { dataHandlers } from "./handlers/dataHandlers";

const apiHandlers = parishApiRoutes(integratedTenant, integratedParishContent)
  .map(({ method, path }) => http[method](path.replace(`/tenants/${integratedTenant}`, "/tenants/:tenantSlug"), () => passthrough()));

export const worker = setupWorker(http.get("/api/v1/liturgy/today", () => passthrough()), ...apiHandlers, ...dataHandlers);
