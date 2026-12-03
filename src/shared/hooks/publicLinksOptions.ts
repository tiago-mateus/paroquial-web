import { queryOptions } from "@tanstack/react-query";
import { getTenantLinks } from "../api/links";

export function publicLinksOptions(tenantSlug: string) {
  return queryOptions({
    queryKey: ["links", tenantSlug],
    queryFn: () => getTenantLinks(tenantSlug),
    enabled: Boolean(tenantSlug),
  });
}
