import { render, screen } from "@testing-library/react";
import { matchRoutes, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LegacyPublicParishRedirect } from "./routes";
import { router } from "./router";

function CurrentAddress() {
  const { pathname, search, hash } = useLocation();
  return <output>{pathname + search + hash}</output>;
}

describe("rotas públicas da paróquia", () => {
  it.each(["calendario", "igrejas", "links"])("resolve /%s/{tenant} no layout público", segment => {
    const matches = matchRoutes(router.routes, `/${segment}/sao-jose`);
    expect(matches?.find(match => match.route.id === "public-parish")?.params.tenantSlug).toBe("sao-jose");
  });

  it("abre o início diretamente na raiz do identificador", () => {
    const matches = matchRoutes(router.routes, "/sao-jose");
    expect(matches?.find(match => match.route.id === "public-parish")?.params.tenantSlug).toBe("sao-jose");
  });

  it("redireciona /inicio/ preservando consulta e fragmento", async () => {
    render(<MemoryRouter initialEntries={["/inicio/sao-jose?origem=link#agenda"]}><Routes>
      <Route path="/inicio/:tenantSlug" element={<LegacyPublicParishRedirect page="home" />} />
      <Route path="/:tenantSlug" element={<CurrentAddress />} />
    </Routes></MemoryRouter>);
    expect(await screen.findByText("/sao-jose?origem=link#agenda")).toBeInTheDocument();
  });

  it("prioriza a administração quando o identificador coincide com uma tela pública", () => {
    const matches = matchRoutes(router.routes, "/links/admin");
    expect(matches?.[0].route.path).toBe("/:tenantSlug/admin");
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
