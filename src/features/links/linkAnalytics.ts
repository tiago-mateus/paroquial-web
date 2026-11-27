import { registerTenantLinkClick } from "../../shared/api/links";

export function trackPublicLinkClick(tenantSlug: string, linkId: string) {
  void registerTenantLinkClick(tenantSlug, linkId, {}).catch(() => undefined);
}
