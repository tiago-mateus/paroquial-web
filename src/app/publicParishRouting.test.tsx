import { render, screen } from "@testing-library/react";
import { matchRoutes, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LegacyPublicFormRedirect, LegacyPublicParishRedirect } from "./routes";
import { initialPublicPage, router } from "./router";
import { matchPublicParishPage, publicFormPath, publicParishPath, publicParishRootPath } from "../shared/lib/publicParishRoutes";

function CurrentAddress() {
  const { pathname, search, hash } = useLocation();
  return <output>{pathname + search + hash}</output>;
}

describe("rotas públicas da paróquia", () => {
  it.each(["links", "agenda", "igrejas", "comunidade"])("resolve /{tenant}/%s no layout público", segment => {
    const matches = matchRoutes(router.routes, `/sao-jose/${segment}`);
    expect(matches?.find(match => match.route.id === "public-parish")?.params.tenantSlug).toBe("sao-jose");
  });

  it("abre o início diretamente na raiz do identificador", () => {
    const matches = matchRoutes(router.routes, "/sao-jose");
    expect(matches?.find(match => match.route.id === "public-parish")?.params.tenantSlug).toBe("sao-jose");
    expect(matchPublicParishPage("/sao-jose")).toBe("home");
    expect(matchPublicParishPage("/sao-jose/links")).toBe("links");
    expect(publicParishRootPath("sao-jose")).toBe("/sao-jose");
    expect(publicParishPath("calendar", "sao-jose")).toBe("/sao-jose/agenda");
    expect(publicFormPath("sao-jose", "catequese")).toBe("/sao-jose/formularios/catequese");
  });

  it.each(["/inicio/sao-jose", "/calendario/sao-jose", "/igrejas/sao-jose", "/comunidade/sao-jose", "/links/sao-jose", "/sao-jose/calendario", "/sao-jose/inicio"])(
    "trata %s como endereço antigo fora do layout público",
    pathname => {
      const matches = matchRoutes(router.routes, pathname);
      expect(matches?.some(match => match.route.id === "public-parish")).toBe(false);
      expect(matches?.at(-1)?.route.id).toMatch(/^legacy:/);
    },
  );

  it.each([
    ["/sao-jose", "home"],
    ["/sao-jose/inicio", "home"],
    ["/inicio/sao-jose", "home"],
    ["/sao-jose/links", "links"],
    ["/links/sao-jose", "links"],
    ["/sao-jose/agenda", "calendar"],
    ["/sao-jose/calendario", "calendar"],
  ] as const)("identifica a página em %s antes de renderizar", (pathname, page) => {
    expect(initialPublicPage(matchRoutes(router.routes, pathname) ?? [], pathname)).toEqual({ tenant: "sao-jose", page });
  });

  it("redireciona /inicio/ para a raiz preservando consulta e fragmento", async () => {
    render(<MemoryRouter initialEntries={["/inicio/sao-jose?origem=ig#canais"]}><Routes>
      <Route path="/inicio/:tenantSlug" element={<LegacyPublicParishRedirect page="home" />} />
      <Route path="/:tenantSlug" element={<CurrentAddress />} />
    </Routes></MemoryRouter>);
    expect(await screen.findByText("/sao-jose?origem=ig#canais")).toBeInTheDocument();
  });

  it("prioriza a administração quando o identificador coincide com uma tela pública", () => {
    const matches = matchRoutes(router.routes, "/sao-jose/admin");
    expect(matches?.[0].route.path).toBe("/:tenantSlug/admin");
    expect(initialPublicPage(matches ?? [], "/sao-jose/admin").page).toBeUndefined();
  });

  it("preserva a data e o fragmento ao redirecionar a agenda antiga", async () => {
    render(<MemoryRouter initialEntries={["/calendario/sao-jose?date=2026-11-27#evento"]}>
      <Routes>
        <Route path="/calendario/:tenantSlug" element={<LegacyPublicParishRedirect page="calendar" />} />
        <Route path="/:tenantSlug/agenda" element={<CurrentAddress />} />
      </Routes>
    </MemoryRouter>);
    expect(await screen.findByText("/sao-jose/agenda?date=2026-11-27#evento")).toBeInTheDocument();
  });

  it("redireciona o formulário público do endereço antigo", async () => {
    render(<MemoryRouter initialEntries={["/formularios/sao-jose/catequese?x=1"]}>
      <Routes>
        <Route path="/formularios/:tenantSlug/:formSlug" element={<LegacyPublicFormRedirect />} />
        <Route path="/:tenantSlug/formularios/:formSlug" element={<CurrentAddress />} />
      </Routes>
    </MemoryRouter>);
    expect(await screen.findByText("/sao-jose/formularios/catequese?x=1")).toBeInTheDocument();
  });
});
