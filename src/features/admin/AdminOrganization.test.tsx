import { AdminLegacyRedirect, AdminSitePage } from "./AdminTaskHubs";
import { AdminSectionTabs } from './AdminSectionTabs';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createMemoryRouter, RouterProvider, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { handlers } from "../../mocks/handlers";
import { baseUrl } from "../../mocks/utils";
import { defaultTheme } from "../../shared/theme/palette";
import { AdminHomePage } from "./AdminContentPage";
import { AdminLayout } from "./AdminLayout";

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

describe("admin organization", () => {
  it('opens Site in highlights with its tab selected', async () => {
    render(<MemoryRouter initialEntries={['/sao-jose/admin/site']}><Routes>
      <Route path="/:tenantSlug/admin/site" element={<AdminSitePage />} />
      <Route path="/:tenantSlug/admin/site/destaques" element={<AdminSectionTabs />} />
    </Routes></MemoryRouter>);
    expect(await screen.findByRole('link', { name: 'Destaques', current: 'page' })).toHaveAttribute('href', '/sao-jose/admin/site/destaques');
  });

  it("saves the palette from the appearance page and rejects invalid colors", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/sao-jose/admin/site/pagina-inicial"]}><Routes><Route path="/:tenantSlug/admin/site/pagina-inicial" element={<AdminHomePage />} /></Routes></MemoryRouter></QueryClientProvider>);
    await screen.findByRole("button", { name: /Imagem de capa/ });
    expect(screen.getByRole("heading", { name: "Aparência do portal", level: 1 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tema e cores/ }));
    fireEvent.click(screen.getByRole("button", { name: "Azul profundo" }));
    const save = screen.getByRole("button", { name: "Publicar alterações" });
    expect(save).toBeEnabled();
    fireEvent.click(screen.getByText("Personalização avançada"));
    fireEvent.change(screen.getByLabelText("Cor principal"), { target: { value: "#FFFFFF" } });
    expect(save).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Azul profundo" }));
    fireEvent.click(save);
    await screen.findByText("Cores salvas neste navegador");
    expect(client.getQueryData<{ theme: { primary: string } }>(["parish-theme", "sao-jose"])?.theme.primary).toBe("#264D78");
  });

  it("keeps published colors and retries only the pending page changes", async () => {
    let colorWrites = 0;
    server.use(
      http.put(`${baseUrl}/api/v1/admin/tenants/sao-jose/theme`, () => {
        colorWrites++;
        return new HttpResponse(null, { status: 204 });
      }),
      http.put(`${baseUrl}/api/v1/admin/tenants/sao-jose`, () => HttpResponse.json({}, { status: 500 }), { once: true }),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["parish-theme", "sao-jose"], { storage: "commercial", theme: defaultTheme });
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/sao-jose/admin/site/pagina-inicial"]}><Routes><Route path="/:tenantSlug/admin/site/pagina-inicial" element={<AdminHomePage />} /></Routes></MemoryRouter></QueryClientProvider>);
    fireEvent.click(await screen.findByRole("button", { name: /Imagem de capa/ }));
    fireEvent.click(screen.getByText("Usar link de imagem"));
    fireEvent.change(screen.getByLabelText("Link da imagem"), { target: { value: "https://example.com/nova-capa.jpg" } });
    fireEvent.click(screen.getByRole("button", { name: "Voltar para Aparência do portal" }));
    fireEvent.click(screen.getByRole("button", { name: /Tema e cores/ }));
    fireEvent.click(screen.getByRole("button", { name: "Azul profundo" }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar alterações" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("As cores foram aplicadas. Não foi possível atualizar os dados da página inicial.");
    expect(colorWrites).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Página inicial publicada")).toBeInTheDocument();
    expect(colorWrites).toBe(1);
    expect(client.getQueryData(["tenant", "sao-jose"])).toMatchObject({ homeHeader: { imageUrl: "https://example.com/nova-capa.jpg" } });
  });

  it("keeps parish navigation active while managing churches", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/sao-jose/admin/paroquia/igrejas"]}><Routes><Route path="/:tenantSlug/admin/*" element={<AdminLayout />} /></Routes></MemoryRouter></QueryClientProvider>);
    expect(screen.queryByRole("link", { name: "Mais" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Paróquia/ }).some(link => link.getAttribute("aria-current") === "page")).toBe(true);
  });

  it("edits contact and schedules inline without hiding the preview", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/sao-jose/admin/site/pagina-inicial"]}><Routes><Route path="/:tenantSlug/admin/site/pagina-inicial" element={<AdminHomePage />} /></Routes></MemoryRouter></QueryClientProvider>);
    await screen.findByRole("button", { name: /Imagem de capa/ });
    expect(screen.queryByLabelText("Telefone ou WhatsApp")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Botões de ação/ }));
    fireEvent.click(screen.getByRole("button", { name: /Secretaria.*Editar/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Telefone ou WhatsApp")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Confissões.*Editar/ }));
    expect(screen.queryByLabelText("Telefone ou WhatsApp")).not.toBeInTheDocument();
    expect(screen.getAllByLabelText("Dias ou período")).toHaveLength(2);
    expect(screen.getByRole("region", { name: "Sua capa" })).toBeInTheDocument();
  });
  it("allows staying with unsaved cover changes or explicitly discarding", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const router = createMemoryRouter([
      { path: "/:tenantSlug/admin/site/pagina-inicial", element: <AdminHomePage /> },
      { path: "/:tenantSlug/admin/site/destaques", element: <p>Site tasks</p> },
    ], { initialEntries: ["/sao-jose/admin/site/pagina-inicial"] });
    render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
    await screen.findByRole("button", { name: /Imagem de capa/ });
    fireEvent.click(screen.getByRole("button", { name: /Imagem de capa/ }));
    fireEvent.click(screen.getByText("Usar link de imagem"));
    const field = screen.getByLabelText("Link da imagem");
    fireEvent.change(field, { target: { value: "https://example.com/unsaved.jpg" } });
    fireEvent.click(screen.getByRole("link", { name: "Destaques" }));
    expect(await screen.findByRole("alertdialog", { name: "Descartar alterações?" })).toBeInTheDocument();
    const stay = screen.getByRole("button", { name: "Continuar editando" });
    expect(stay).toHaveFocus();
    fireEvent.click(stay);
    expect(screen.getByLabelText("Link da imagem")).toHaveValue("https://example.com/unsaved.jpg");
    fireEvent.click(screen.getByRole("link", { name: "Destaques" }));
    fireEvent.click(await screen.findByRole("button", { name: "Descartar e sair" }));
    expect(await screen.findByText("Site tasks")).toBeInTheDocument();
  });

  it("preserves creation parameters when opening a legacy church URL", async () => {
    render(<MemoryRouter initialEntries={["/sao-jose/admin/igrejas?action=new"]}><Routes>
      <Route path="/:tenantSlug/admin/igrejas" element={<AdminLegacyRedirect path="paroquia/igrejas" />} />
      <Route path="/:tenantSlug/admin/paroquia/igrejas" element={<Destination />} />
    </Routes></MemoryRouter>);
    expect(await screen.findByText("/sao-jose/admin/paroquia/igrejas?action=new")).toBeInTheDocument();
  });

});

function Destination() { const location = useLocation(); return <p>{location.pathname + location.search}</p>; }
