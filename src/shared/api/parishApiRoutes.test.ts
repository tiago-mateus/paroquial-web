import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("preserves the SPA rewrite when no parish is enabled", async () => {
  vi.stubEnv("VITE_PAROQUIAL_API_TENANT", "");
  const { config } = await import("../../../vercel");
  expect(config.rewrites).toEqual([
    { source: "/((?!api/|assets/).*)", destination: "/index.html" },
  ]);
});

it("rewrites migrated resources for renamed parishes while admin routes remain authenticated", async () => {
  vi.stubEnv("VITE_PAROQUIAL_API_TENANT", "sao-jose");
  vi.stubEnv("PAROQUIAL_API_ORIGIN", "https://api.example.test/");
  const { config } = await import("../../../vercel");
  expect(config.rewrites.slice(0, -1).map(route => route.source)).toEqual([
    "/api/v1/tenants/:tenantSlug",
    "/api/v1/tenants/:tenantSlug/community/intentions",
    "/api/v1/tenants/:tenantSlug/community/intentions/:id",
    "/api/v1/tenants/:tenantSlug/community/intentions/:id/pray",
    "/api/v1/tenants/:tenantSlug/community/intentions/:id/report",
    "/api/v1/admin/tenants/:tenantSlug/community/summary",
    "/api/v1/admin/tenants/:tenantSlug/community/intentions",
    "/api/v1/admin/tenants/:tenantSlug/community/intentions/:id",
    "/api/v1/admin/tenants/:tenantSlug/community/settings",
    "/api/v1/tenants/:tenantSlug/analytics/views",
    "/api/v1/admin/tenants/:tenantSlug/analytics",
    "/api/v1/admin/tenants/:tenantSlug",
    "/api/v1/admin/tenants/:tenantSlug/slug",
    "/api/v1/tenants/:tenantSlug/links",
    "/api/v1/tenants/:tenantSlug/links/:linkId/click",
    "/api/v1/admin/tenants/:tenantSlug/links",
    "/api/v1/admin/tenants/:tenantSlug/links/:linkId",
    "/api/v1/liturgy/today",
  ]);
  for (const { source, destination } of config.rewrites.slice(0, -1)) {
    expect(destination).toBe("https://api.example.test" + source);
  }
});

it("rejects activation without a valid API origin", async () => {
  vi.stubEnv("VITE_PAROQUIAL_API_TENANT", "sao-jose");
  vi.stubEnv("PAROQUIAL_API_ORIGIN", "");
  await expect(import("../../../vercel")).rejects.toThrow("PAROQUIAL_API_ORIGIN");
});

it.each([
  ["VITE_PAROQUIAL_API_CHURCHES", "churches", "banners"],
  ["VITE_PAROQUIAL_API_HIGHLIGHTS", "banners", "churches"],
])("enables %s independently for the configured parish", async (flag, enabled, disabled) => {
  vi.stubEnv("VITE_PAROQUIAL_API_TENANT", "sao-jose");
  vi.stubEnv("PAROQUIAL_API_ORIGIN", "https://api.example.test");
  vi.stubEnv("VITE_PAROQUIAL_API_CHURCHES", "false");
  vi.stubEnv("VITE_PAROQUIAL_API_HIGHLIGHTS", "false");
  vi.stubEnv(flag, "true");
  const { config } = await import("../../../vercel");
  const paths = config.rewrites.map(route => route.source);
  expect(paths).toContain(`/api/v1/tenants/:tenantSlug/${enabled}`);
  expect(paths).toContain(`/api/v1/admin/tenants/:tenantSlug/${enabled}`);
  expect(paths).not.toContain(`/api/v1/tenants/:tenantSlug/${disabled}`);
  expect(paths).not.toContain(`/api/v1/tenants/outra-paroquia/${enabled}`);
  expect(paths.includes("/api/v1/admin/tenants/:tenantSlug/banners/order")).toBe(enabled === "banners");
});

it("saves the new highlight order in one request when the area is integrated", async () => {
  vi.stubEnv("VITE_LAUNCH_MODE", "true");
  vi.stubEnv("VITE_PAROQUIAL_API_TENANT", "sao-jose");
  vi.stubEnv("VITE_PAROQUIAL_API_HIGHLIGHTS", "true");
  const fetch = vi.fn(async () => Response.json([]));
  vi.stubGlobal("fetch", fetch);
  const { reorderTenantBanners } = await import("./banners");
  await reorderTenantBanners("sao-jose", [
    { id: "second", titulo: "Segundo" },
    { id: "first", titulo: "Primeiro" },
  ]);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith("/api/v1/admin/tenants/sao-jose/banners/order", expect.objectContaining({
    method: "PUT",
    body: JSON.stringify({ ids: ["second", "first"] }),
  }));
});

it('enables persistent calendar routes only behind their own flag', async () => {
  vi.stubEnv('VITE_PAROQUIAL_API_TENANT', 'sao-jose');
  vi.stubEnv('PAROQUIAL_API_ORIGIN', 'https://api.example.test');
  vi.stubEnv('VITE_PAROQUIAL_API_EVENTS', 'true');
  const { config } = await import('../../../vercel');
  const paths = config.rewrites.map(route => route.source);
  expect(paths).toContain('/api/v1/tenants/:tenantSlug/events');
  expect(paths).toContain('/api/v1/admin/tenants/:tenantSlug/events');
  expect(paths).toContain('/api/v1/admin/tenants/:tenantSlug/events/:eventId');
  expect(paths).not.toContain('/api/v1/tenants/outra-paroquia/events');
});
