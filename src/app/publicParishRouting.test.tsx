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
  it.each(["inicio", "calendario", "igrejas", "links"])("resolve /%s/{tenant} no layout público", segment => {
    const matches = matchRoutes(router.routes, `/${segment}/sao-jose`);
    expect(matches?.find(match => match.route.id === "public-parish")?.params.tenantSlug).toBe("sao-jose");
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
