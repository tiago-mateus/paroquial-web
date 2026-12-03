import { queryOptions, useQuery } from "@tanstack/react-query";
import { getTenant } from "../api/tenants";

export function publicTenantOptions(tenantSlug: string) {
  return queryOptions({
    queryKey: ["tenant", tenantSlug],
    queryFn: () => getTenant(tenantSlug),
    enabled: Boolean(tenantSlug),
  });
}

export function usePublicTenant(tenantSlug: string, options: { retry?: false | number } = {}) {
  return useQuery({ ...publicTenantOptions(tenantSlug), ...options });
}
