export function needsLaunchMocks(
  tenant: string,
  integratedTenant: string,
  content: { events: boolean; churches: boolean; highlights: boolean },
) {
  // The configured slug is a stable reference. The proxy also resolves
  // renamed addresses, so a route slug need not match it.
  const apiConfigured = integratedTenant.length <= 64 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(integratedTenant);
  return Boolean(tenant) && !(apiConfigured && content.events && content.churches && content.highlights);
}
