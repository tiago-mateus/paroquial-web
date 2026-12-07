export function needsLaunchMocks(tenant: string, integratedTenant: string) {
  return tenant === "sao-jose" && integratedTenant !== tenant;
}

export function isLaunchMockRequest(pathname: string, integratedTenant: string) {
  const tenant = /^\/api\/v1\/(?:admin\/)?tenants\/([^/]+)(?:\/|$)/.exec(pathname)?.[1];
  return tenant !== undefined && needsLaunchMocks(tenant, integratedTenant);
}
