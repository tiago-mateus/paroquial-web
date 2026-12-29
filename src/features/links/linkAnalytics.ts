import { isParishPreview } from "../../shared/lib/publicParishRoutes";
import { registerTenantLinkClick } from "../../shared/api/links";

export function trackPublicLinkClick(tenantSlug: string, linkId: string) {
  if (isParishPreview()) return;
  void registerTenantLinkClick(tenantSlug, linkId, {}).catch(() => undefined);
}
