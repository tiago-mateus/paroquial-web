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

  it("alterna entre celular e desktop sem perder a versão em conferência", async () => {
    renderAppearance();
    await choose(/Clássico/);
    fireEvent.change(screen.getByLabelText(/Nome exibido/), { target: { value: "Paróquia em dia de celebração" } });
    const frame = () => screen.getByRole("region", { name: "Prévia rolável da página de links" });
    expect(frame()).toHaveAttribute("data-preview-device", "mobile");

    fireEvent.click(screen.getByRole("button", { name: "Desktop" }));
    expect(frame()).toHaveAttribute("data-preview-device", "desktop");
    expect(frame().querySelector("[inert]")).toHaveStyle({ width: "1440px" });
    expect(frame()).toHaveTextContent("Paróquia em dia de celebração");
    fireEvent.click(screen.getByRole("button", { name: "Publicado" }));
    expect(frame()).toHaveTextContent("Paróquia Santo Antônio de Pádua");
    expect(frame()).not.toHaveTextContent("Paróquia em dia de celebração");

    fireEvent.click(screen.getByRole("button", { name: "Celular" }));
    expect(screen.getByRole("button", { name: "Publicado" })).toHaveAttribute("aria-pressed", "true");
    expect(frame().querySelector("[inert]")).toHaveStyle({ width: "390px" });
    fireEvent.click(screen.getByRole("button", { name: "Rascunho" }));
    expect(frame()).toHaveTextContent("Paróquia em dia de celebração");
    expect((await getTenant("sao-jose")).linksPage).toBeUndefined();
  });

  it("mostra a versão sem foto, o recorte e a recuperação quando a imagem falha", async () => {
    renderAppearance();
    await choose(/^Destaque/);
    fireEvent.click(screen.getByRole("switch", { name: /Destacar YouTube/ }));
    const editor = screen.getByRole("group", { name: "Prévia do destaque de YouTube" });
    const field = within(editor).getByLabelText("Imagem do destaque (opcional)");
    const image = () => editor.querySelector("img");
    expect(image()).toBeNull();
    expect(within(editor).getByRole("status")).toHaveTextContent("Sem imagem");
    expect(editor).toHaveTextContent("Missas transmitidas ao vivo");

    const url = "https://site.com/foto.jpg";
    fireEvent.change(field, { target: { value: url } });
    expect(field).toHaveAccessibleDescription(/recorte é central, na proporção 16:7/);
    expect(image()).toHaveAttribute("src", url);
    fireEvent.error(image()!);
    expect(within(editor).getByRole("status")).toHaveTextContent("Não foi possível carregar a imagem");

    fireEvent.change(field, { target: { value: "https://site.com/outra.jpg" } });
    expect(within(editor).getByRole("status")).toHaveTextContent("Carregando imagem");
    fireEvent.load(image()!);
    expect(within(editor).getByRole("status")).toHaveTextContent("Imagem carregada");
    expect(screen.getByRole("region", { name: "Prévia rolável da página de links" }).querySelector('img[src="https://site.com/outra.jpg"]')).toBeInTheDocument();

    fireEvent.change(field, { target: { value: "ftp://site.com/outra.jpg" } });
    expect(image()).toBeNull();
    expect(publish()).toBeDisabled();
    fireEvent.click(screen.getByRole("switch", { name: /Destacar YouTube/ }));
    expect(publish()).toBeEnabled();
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
    expect(screen.getByText(/não destaca canais/)).toBeInTheDocument();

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
    const before = (await getAdminTenantLinks("sao-jose")).map(({ id, order }) => ({ id, order }));
    await choose(/Mosaico/);
    fireEvent.click(await screen.findByRole("switch", { name: /Destacar YouTube/ }, slow));
    expect(screen.getByRole("region", { name: "Prévia rolável da página de links" })).toBeInTheDocument();
    fireEvent.click(publish());

    await waitFor(async () => expect((await getAdminTenantLinks("sao-jose")).find((link) => link.id === "link-youtube")?.featured).toBe(true));
    const after = await getAdminTenantLinks("sao-jose");
    expect(after.find((link) => link.id === "link-site")?.featured).toBeFalsy();
    expect(after.map(({ id, order }) => ({ id, order }))).toEqual(before);
  });

  it("alerta quando as cores escolhidas têm pouco contraste", async () => {
    renderAppearance();
    await choose(/Clássico/);
    fireEvent.change(screen.getByLabelText("Cor do texto"), { target: { value: "#dddddd" } });
    expect(await screen.findByText(/Texto: contraste/, {}, slow)).toBeInTheDocument();
  });
});
