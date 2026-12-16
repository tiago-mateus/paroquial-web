import { render, screen } from "@testing-library/react";
import { matchRoutes, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LegacyPublicParishRedirect } from "./routes";
import { initialPublicPage, router } from "./router";
import { matchPublicParishPage, publicParishPath, publicParishRootPath } from "../shared/lib/publicParishRoutes";

function CurrentAddress() {
  const { pathname, search, hash } = useLocation();
  return <output>{pathname + search + hash}</output>;
}

describe("rotas públicas da paróquia", () => {
  it.each(["inicio", "calendario", "igrejas", "comunidade"])("resolve /%s/{tenant} no layout público", segment => {
    const matches = matchRoutes(router.routes, `/${segment}/sao-jose`);
    expect(matches?.find(match => match.route.id === "public-parish")?.params.tenantSlug).toBe("sao-jose");
  });

  it("abre os links diretamente na raiz do identificador", () => {
    const matches = matchRoutes(router.routes, "/sao-jose");
    expect(matches?.find(match => match.route.id === "public-parish")?.params.tenantSlug).toBe("sao-jose");
    expect(matchPublicParishPage("/sao-jose")).toBe("links");
    expect(matchPublicParishPage("/inicio/sao-jose")).toBe("home");
    expect(publicParishRootPath("sao-jose")).toBe("/sao-jose");
    expect(publicParishPath("home", "sao-jose")).toBe("/inicio/sao-jose");
  });

  it("mantém /links/{tenant} como endereço antigo fora do layout público", () => {
    const matches = matchRoutes(router.routes, "/links/sao-jose");
    expect(matches?.some(match => match.route.id === "public-parish")).toBe(false);
    expect(matches?.at(-1)?.route.path).toBe("/links/:tenantSlug");
  });

  it.each(["/sao-jose", "/sao-jose/links", "/links/sao-jose"])("identifica os links em %s antes de renderizar", pathname => {
    expect(initialPublicPage(matchRoutes(router.routes, pathname) ?? [], pathname)).toEqual({ tenant: "sao-jose", page: "links" });
  });

  it("redireciona /links/ para a raiz preservando consulta e fragmento", async () => {
    render(<MemoryRouter initialEntries={["/links/sao-jose?origem=ig#canais"]}><Routes>
      <Route path="/links/:tenantSlug" element={<LegacyPublicParishRedirect page="links" />} />
      <Route path="/:tenantSlug" element={<CurrentAddress />} />
    </Routes></MemoryRouter>);
    expect(await screen.findByText("/sao-jose?origem=ig#canais")).toBeInTheDocument();
  });

  it("prioriza a administração quando o identificador coincide com uma tela pública", () => {
    const matches = matchRoutes(router.routes, "/links/admin");
    expect(matches?.[0].route.path).toBe("/:tenantSlug/admin");
    expect(initialPublicPage(matches ?? [], "/links/admin").page).toBeUndefined();
  });

  it("preserva a data e o fragmento ao redirecionar um link antigo", async () => {
    render(<MemoryRouter initialEntries={["/sao-jose/calendario?date=2026-11-27#evento"]}>
      <Routes>
        <Route path="/:tenantSlug/calendario" element={<LegacyPublicParishRedirect page="calendar" />} />
        <Route path="/calendario/:tenantSlug" element={<CurrentAddress />} />
      </Routes>
    </MemoryRouter>);
    expect(await screen.findByText("/calendario/sao-jose?date=2026-11-27#evento")).toBeInTheDocument();
  });
});
