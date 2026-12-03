import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { handlers } from "../../mocks/handlers";
import { baseUrl } from "../../mocks/utils";
import { PublicLinksPage } from "./PublicLinksPage";
import { getLinkDomain, normalizeLinkUrl } from "./linkPresentation";

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("PublicLinksPage", () => {
  it("exibe somente links ativos, ordenados e com URLs normalizadas", async () => {
    renderPage("sao-jose");

    expect(await screen.findByRole("heading", { name: "Paróquia Santo Antônio de Pádua", level: 1 })).toBeInTheDocument();
    const list = await screen.findByRole("list", { name: "Links" });
    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(7));
    expect(screen.queryByRole("button", { name: /Confissões/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Canal desativado")).not.toBeInTheDocument();

    const links = within(list).getAllByRole("link");
    expect(links[0]).toHaveAccessibleName("Site oficial (abre em nova aba)");
    expect(links[0]).toHaveAttribute("href", "https://paroquiasantoantonio.org.br");
    expect(screen.getByRole("link", { name: "E-mail" })).toHaveAttribute("href", "mailto:secretaria@paroquia.org.br");
    expect(screen.getByRole("link", { name: "Telefone" })).toHaveAttribute("href", "tel:+551133332211");
  });

  it("mantém o modelo Institucional nas paróquias sem configuração gravada", async () => {
    const { container } = renderPage("sao-jose");
    await screen.findByRole("list", { name: "Links" });
    expect(container.querySelector("[data-template]")).toHaveAttribute("data-template", "institutional");
  });

  it("indica as áreas internas da paróquia sem depender da navegação inferior", async () => {
    renderPage("sao-jose");

    const nav = await screen.findByRole("navigation", { name: "Mais da paróquia" });
    expect(within(nav).getByRole("link", { name: /Agenda/ })).toHaveAttribute("href", "/calendario/sao-jose");
    expect(within(nav).getByRole("link", { name: /Início/ })).toHaveAttribute("href", "/inicio/sao-jose");
    expect(await within(nav).findByRole("link", { name: /Igrejas/ })).toHaveAttribute("href", "/igrejas/sao-jose");
  });

  it("não oferece o atalho de igrejas quando o mapa está bloqueado", async () => {
    renderPage("nossa-senhora");

    const nav = await screen.findByRole("navigation", { name: "Mais da paróquia" });
    await waitFor(() => expect(within(nav).queryByRole("link", { name: /Igrejas/ })).not.toBeInTheDocument());
    expect(within(nav).getByRole("link", { name: /Agenda/ })).toBeInTheDocument();
  });

  it("respeita o modelo e os atalhos configurados pela paróquia", async () => {
    server.use(http.get(`${baseUrl}/api/v1/tenants/:tenantSlug`, ({ params }) => HttpResponse.json({
      id: "t", slug: String(params.tenantSlug), name: "Paróquia Teste", cidade: "Fortaleza", estado: "CE",
      linksPage: { version: 1, template: "mosaic", shortcuts: { agenda: false } },
    })));
    const { container } = renderPage("sao-jose");

    expect(await screen.findByRole("heading", { name: "Paróquia Teste", level: 1 })).toBeInTheDocument();
    expect(container.querySelector("[data-template]")).toHaveAttribute("data-template", "mosaic");
    const nav = await screen.findByRole("navigation", { name: "Mais da paróquia" });
    expect(within(nav).queryByRole("link", { name: /Agenda/ })).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /Início/ })).toBeInTheDocument();
  });

  it("registra uma tentativa de clique sem bloquear o destino", async () => {
    let attempts = 0;
    server.use(http.post(`${baseUrl}/api/v1/tenants/:tenantSlug/links/:linkId/click`, () => {
      attempts += 1;
      return new HttpResponse(null, { status: 204 });
    }));
    renderPage("sao-jose");

    const link = await screen.findByRole("link", { name: "Instagram (abre em nova aba)" });
    fireEvent.click(link);
    expect(link).toHaveAttribute("target", "_blank");
    await waitFor(() => expect(attempts).toBe(1));
  });

  it("exibe estados vazio, erro e paróquia inexistente", async () => {
    const empty = renderPage("nossa-senhora");
    expect(await screen.findByText("Nenhum link disponível no momento.")).toBeInTheDocument();
    empty.unmount();

    const error = renderPage("erro-links");
    expect(await screen.findByText("Não foi possível carregar os links")).toBeInTheDocument();
    error.unmount();

    renderPage("tenant-inexistente");
    expect(await screen.findByText("Paróquia não encontrada")).toBeInTheDocument();
  });
});

describe("linkPresentation", () => {
  it("normaliza protocolos e extrai domínios com segurança", () => {
    expect(normalizeLinkUrl("paroquia.org.br")).toBe("https://paroquia.org.br");
    expect(normalizeLinkUrl("mailto:contato@paroquia.org.br")).toBe("mailto:contato@paroquia.org.br");
    expect(getLinkDomain("https://www.instagram.com/paroquia")).toBe("instagram.com");
    expect(getLinkDomain("tel:+5511999999999")).toBeNull();
  });
});

function renderPage(tenantSlug: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/${tenantSlug}`]}>
        <Routes><Route path="/:tenantSlug" element={<PublicLinksPage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
