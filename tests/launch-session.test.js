/* global Response, Request, URL */
import { createHmac } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import handler from "../api/launch-session.js";
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it("resolve o endereço atual sem invalidar o cookie assinado com o endereço original", async () => {
  const secret = "test-secret-".repeat(4);
  vi.stubEnv("PAROQUIAL_ADMIN_EMAIL", "admin@example.com");
  vi.stubEnv("PAROQUIAL_ADMIN_PASSWORD", "test-password");
  vi.stubEnv("PAROQUIAL_SESSION_SECRET", secret);
  vi.stubEnv("PAROQUIAL_ADMIN_TENANT", "sao-jose");
  vi.stubEnv("PAROQUIAL_API_ORIGIN", "https://api.example.test");
  const expiration = String(Math.floor(Date.now() / 1000) + 3600);
  const signature = createHmac("sha256", secret).update(JSON.stringify(["admin@example.com", "test-password", "sao-jose", expiration])).digest("base64url");
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ id: "stable-id", slug: "novo-endereco", name: "São José" }));
  vi.stubGlobal("fetch", fetchMock);
  const response = await handler.fetch(new Request("https://app.example.test/api/launch-session", { headers: { cookie: `__Host-paroquial-session=${expiration}.${signature}` } }));
  expect(response.status).toBe(200);
  expect((await response.json()).adminTenants[0]).toMatchObject({ id: "stable-id", slug: "novo-endereco" });
  expect(fetchMock).toHaveBeenCalledWith(new URL("https://api.example.test/api/v1/tenants/sao-jose"), expect.any(Object));
});
it("não consulta a API nem expõe a sessão para um cookie inválido", async () => {
  vi.stubEnv("PAROQUIAL_ADMIN_EMAIL", "admin@example.com"); vi.stubEnv("PAROQUIAL_ADMIN_PASSWORD", "password"); vi.stubEnv("PAROQUIAL_SESSION_SECRET", "secret".repeat(8));
  const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
  const response = await handler.fetch(new Request("https://app.example.test/api/launch-session"));
  expect(response.status).toBe(401); expect(fetchMock).not.toHaveBeenCalled();
});
