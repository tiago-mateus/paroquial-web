import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { publicLinks } from "../../mocks/data/links";
import { tenants } from "../../mocks/data/tenants";
import { handlers } from "../../mocks/handlers";
import { getAdminTenantLinks } from "../../shared/api/links";
import { getTenant } from "../../shared/api/tenants";
import { AdminChannelsPage } from "./AdminContentPage";

vi.setConfig({ testTimeout: 30_000 });
const server = setupServer(...handlers);
let linksSnapshot = "";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => { linksSnapshot = JSON.stringify(publicLinks); });
afterEach(() => {
  server.resetHandlers();
  tenants.forEach((tenant) => { delete tenant.linksPage; });
  publicLinks.splice(0, publicLinks.length, ...JSON.parse(linksSnapshot));
});
afterAll(() => server.close());

function renderAppearance(tenantSlug = "sao-jose") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[`/${tenantSlug}/admin/site/canais?aba=aparencia`]}>
    <Routes><Route path="/:tenantSlug/admin/site/canais" element={<AdminChannelsPage />} /></Routes>
  </MemoryRouter></QueryClientProvider>);
}

const previewTemplate = () => screen.getByRole("region", { name: "Prévia rolável da página de links" }).querySelector("[data-template]")?.getAttribute("data-template");
const publish = () => screen.getByRole("button", { name: "Publicar alterações" });
const slow = { timeout: 8_000 };
async function choose(name: RegExp) { fireEvent.click(await screen.findByRole("radio", { name }, slow)); }

describe("Aparência da página de links", () => {
  it("lista os seis modelos, marca o Institucional nas paróquias antigas e mostra a prévia real", async () => {
    renderAppearance();
    await screen.findByRole("radio", { name: /Institucional/ }, slow);
    expect(document.querySelectorAll('input[name="links-template"]')).toHaveLength(6);
    expect(screen.getByRole("radio", { name: /Institucional/ })).toBeChecked();
    expect(previewTemplate()).toBe("institutional");
    expect(within(screen.getByRole("region", { name: "Prévia rolável da página de links" })).getByRole("heading", { level: 1, name: "Paróquia Santo Antônio de Pádua", hidden: true })).toBeInTheDocument();
    expect(publish()).toBeDisabled();
  });

  it("trocar de modelo só altera o rascunho e permite comparar com o publicado", async () => {
    renderAppearance();
    await choose(/Clássico/);

    expect(previewTemplate()).toBe("classic");
    expect(await screen.findByText("Alterações não publicadas", {}, slow)).toBeInTheDocument();
    expect(publish()).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Publicado" }));
    expect(previewTemplate()).toBe("institutional");
    fireEvent.click(screen.getByRole("button", { name: "Rascunho" }));
    expect(previewTemplate()).toBe("classic");
    expect((await getTenant("sao-jose")).linksPage).toBeUndefined();
  });

  it("publica o modelo sem apagar links e sem afetar outra paróquia", async () => {
    renderAppearance();
    const before = (await getAdminTenantLinks("sao-jose")).length;
    await choose(/Mosaico/);
    fireEvent.click(publish());

    await waitFor(async () => expect((await getTenant("sao-jose")).linksPage).toMatchObject({ version: 1, template: "mosaic" }));
    expect(await getAdminTenantLinks("sao-jose")).toHaveLength(before);
    expect((await getTenant("nossa-senhora")).linksPage).toBeUndefined();
    await waitFor(() => expect(publish()).toBeDisabled());
  });

  it("exibe somente os ajustes compatíveis com o modelo e preserva o que foi digitado ao trocar", async () => {
    renderAppearance();
    await choose(/Clássico/);
    expect(screen.getByLabelText("Foto de perfil")).toBeInTheDocument();
    expect(screen.queryByLabelText("Imagem de capa")).not.toBeInTheDocument();
    expect(screen.getByText(/não destaca links/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Foto de perfil"), { target: { value: "https://site.com/perfil.jpg" } });
    await choose(/Institucional/);
    expect(screen.getByLabelText("Imagem de capa")).toBeInTheDocument();
    expect(screen.queryByLabelText("Foto de perfil")).not.toBeInTheDocument();
    await choose(/Clássico/);
    expect(screen.getByLabelText("Foto de perfil")).toHaveValue("https://site.com/perfil.jpg");
  });

  it("impede publicar endereços de imagem inválidos", async () => {
    renderAppearance();
    await choose(/Clássico/);
    fireEvent.change(screen.getByLabelText("Foto de perfil"), { target: { value: "ftp://site.com/foto.jpg" } });

    expect(screen.getByRole("alert")).toHaveTextContent("https://");
    expect(publish()).toBeDisabled();
  });

  it("destaca um link no Mosaico e grava o destaque junto com a aparência", async () => {
    renderAppearance();
    await choose(/Mosaico/);
    fireEvent.click(await screen.findByRole("switch", { name: /Destacar YouTube/ }, slow));
    expect(screen.getByRole("region", { name: "Prévia rolável da página de links" })).toBeInTheDocument();
    fireEvent.click(publish());

    await waitFor(async () => expect((await getAdminTenantLinks("sao-jose")).find((link) => link.id === "link-youtube")?.featured).toBe(true));
    expect((await getAdminTenantLinks("sao-jose")).find((link) => link.id === "link-site")?.featured).toBeFalsy();
  });

  it("alerta quando as cores escolhidas têm pouco contraste", async () => {
    renderAppearance();
    await choose(/Clássico/);
    fireEvent.change(screen.getByLabelText("Cor do texto"), { target: { value: "#dddddd" } });
    expect(await screen.findByText(/Texto: contraste/, {}, slow)).toBeInTheDocument();
  });
});
