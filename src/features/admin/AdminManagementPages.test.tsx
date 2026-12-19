import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { getTenantBanners } from "../../shared/api/banners";
import { getTenantChurches } from "../../shared/api/churches";
import { getAdminTenantLinks } from "../../shared/api/links";
import { getTenant } from "../../shared/api/tenants";
import { AppToaster } from "../../shared/components/AppToaster";
import { baseUrl } from "../../mocks/utils";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { handlers } from "../../mocks/handlers";
import { AdminChurchesPage } from "./AdminChurchesPage";
import { AdminChannelsPage, AdminHighlightsPage, AdminHomePage } from "./AdminContentPage";
import { AdminParishPage } from "./AdminParishPage";
import { AdminSchedulesPage } from "./AdminSchedulesPage";
import { AdminSettingsPage } from "./AdminSettingsPage";

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
afterEach(() => { server.resetHandlers(); vi.restoreAllMocks(); });

describe("áreas administrativas públicas", () => {
  it("adapta o cadastro ao tipo escolhido e protege o rascunho ao abrir um homônimo", async () => {
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/paroquia/igrejas?action=new", "paroquia/igrejas");
    const name = await screen.findByLabelText("Nome");
    fireEvent.change(name, { target: { value: "Capela Nossa Senhora de Fátima" } });
    fireEvent.click(screen.getByRole("radio", { name: "Comunidade" }));
    expect(screen.getByRole("dialog", { name: "Nova comunidade" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByRole("heading", { name: "Onde fica a comunidade?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cadastrar comunidade" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    const open = await screen.findByRole("button", { name: /Ver cadastro existente de Capela Nossa Senhora de Fátima/ });
    fireEvent.click(open);
    fireEvent.click(screen.getByRole("button", { name: "Continuar editando" }));
    expect(screen.getByLabelText("Nome")).toHaveValue("Capela Nossa Senhora de Fátima");
    expect(screen.getByRole("radio", { name: "Comunidade" })).toBeChecked();
    fireEvent.click(open);
    fireEvent.click(screen.getByRole("button", { name: "Descartar e abrir" }));
    expect(screen.getByRole("dialog", { name: "Editar igreja" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Capela" })).toBeChecked();
  });

  it("distingue falha de verificação de conteúdo vazio e permite tentar de novo", async () => {
    const url = `${baseUrl}/api/v1/tenants/sao-jose/banners`;
    server.use(http.get(url, () => HttpResponse.json([])));
    server.use(http.get(url, () => HttpResponse.json({}, { status: 500 }), { once: true }));
    renderPage(<AdminSettingsPage />, "/sao-jose/admin/site/status", "site/status");

    expect(await screen.findByText("Não foi possível verificar")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente: Destaques da página inicial" }));
    expect(await screen.findByText("Sem destaques publicados")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gerenciar destaques" })).toHaveAttribute("href", "/sao-jose/admin/site/destaques");
  });
  it.each([
    { page: <AdminChannelsPage />, route: "site/canais", endpoint: "admin/tenants/sao-jose/links", loading: "Carregando canais…", empty: "Adicione o primeiro canal da paróquia." },
    { page: <AdminHighlightsPage />, route: "site/destaques", endpoint: "admin/tenants/sao-jose/banners", loading: "Carregando destaques…", empty: "Nenhum destaque publicado" },
  ])("mantém o estado de carregamento de $route até a resposta", async ({ page, route, endpoint, loading, empty }) => {
    let release = () => {};
    const response = new Promise<void>(resolve => { release = resolve; });
    server.use(http.get(`${baseUrl}/api/v1/${endpoint}`, async () => {
      await response;
      return HttpResponse.json([]);
    }));
    renderPage(page, `/sao-jose/admin/${route}`, route);

    try {
      expect(screen.getByRole("status", { name: loading })).toBeInTheDocument();
      expect(screen.queryByText(empty)).not.toBeInTheDocument();
    } finally {
      release();
    }

    expect(await screen.findByText(empty)).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: loading })).not.toBeInTheDocument();
  });

  it("edita uma igreja e atualiza a lista", async () => {
    server.use(http.put(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/churches/:churchId`, () =>
      HttpResponse.json({ message: "Erro temporário" }, { status: 500 }), { once: true }));
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/igrejas", "igrejas");
    fireEvent.click(await screen.findByRole("button", { name: /Igreja Matriz São José/ }, { timeout: 3_000 }));
    const dialog = within(screen.getByRole("dialog", { name: "Editar igreja" }));
    const name = dialog.getByLabelText("Nome");
    const save = dialog.getByRole("button", { name: "Salvar alterações" });
    fireEvent.change(name, { target: { value: "Igreja Matriz São José - Centro" } });
    fireEvent.click(save);
    expect(await dialog.findByRole("alert")).toHaveTextContent("Não foi possível salvar. Seus dados foram mantidos. Tente novamente.");
    expect(name).toHaveValue("Igreja Matriz São José - Centro");
    expect(await getTenantChurches("sao-jose")).toEqual(expect.arrayContaining([expect.objectContaining({ nome: "Igreja Matriz São José" })]));

    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Editar igreja" })).not.toBeInTheDocument());
    const list = within(screen.getByRole("region", { name: "Locais cadastrados" }));
    expect(list.getByRole("button", { name: "Editar Igreja Matriz São José - Centro" })).toBeInTheDocument();
    expect(list.queryByRole("button", { name: "Editar Igreja Matriz São José" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Igreja Matriz São José - Centro" })).toBeInTheDocument();
  });

  it("busca igrejas pelo endereço e explica quando não há resultado", async () => {
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/paroquia/igrejas", "paroquia/igrejas");
    const search = await screen.findByRole("searchbox", { name: "Buscar igreja ou endereço" });
    await screen.findByRole("button", { name: /Editar Capela Nossa Senhora de Fátima/ });
    fireEvent.change(search, { target: { value: "Ponta da Serra" } });
    expect(screen.getByRole("button", { name: /Editar Capela Nossa Senhora de Fátima/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar Igreja Matriz São José/ })).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: "local inexistente" } });
    expect(screen.getByText("Nenhum local encontrado")).toBeInTheDocument();
  });

  it("gerencia canais ativos e inativos", async () => {
    renderPage(<AdminChannelsPage />, "/sao-jose/admin/site/canais", "site/canais");
    fireEvent.click(await screen.findByRole("button", { name: "Editar canal Canal desativado" }));
    expect(screen.getByLabelText("Mostrar no site")).not.toBeChecked();
    fireEvent.change(screen.getByLabelText("Nome do canal"), { target: { value: "Canal arquivado" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByRole("button", { name: "Editar canal Canal arquivado" })).toBeInTheDocument();
    expect(screen.getByText("Oculto no site")).toBeInTheDocument();
  });

  it("protege a edição de canais até que o descarte seja confirmado", async () => {
    renderPage(<AdminChannelsPage />, "/sao-jose/admin/site/canais", "site/canais");
    fireEvent.click(await screen.findByRole("button", { name: "Novo canal" }));
    fireEvent.click(screen.getByRole("button", { name: "Link personalizado" }));
    fireEvent.change(screen.getByLabelText("Nome do canal"), { target: { value: "Rascunho do canal" } });
    fireEvent.click(screen.getByRole("button", { name: "Fechar formulário" }));
    expect(screen.getByRole("dialog", { name: "Novo canal personalizado" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continuar editando" }));
    expect(screen.getByLabelText("Nome do canal")).toHaveValue("Rascunho do canal");
    fireEvent.click(screen.getByRole("button", { name: "Fechar formulário" }));
    fireEvent.click(screen.getByRole("button", { name: "Descartar e sair" }));
    expect(screen.queryByRole("dialog", { name: "Novo canal personalizado" })).not.toBeInTheDocument();
  });

  it("reordena canais pelas setas do teclado", async () => {
    renderPage(<AdminChannelsPage />, "/sao-jose/admin/site/canais", "site/canais");
    const initial = await screen.findAllByRole("button", { name: /^Editar canal / });
    const second = initial[1].getAttribute("aria-label");
    expect(screen.queryByRole("button", { name: /Arrastar canal/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reordenar" }));
    const firstHandle = (await screen.findAllByRole("button", { name: /Arrastar canal .* para reordenar/ }))[0];
    firstHandle.focus();
    fireEvent.keyDown(firstHandle, { key: "ArrowDown" });
    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));
    await waitFor(() => expect(screen.getAllByRole("button", { name: /^Editar canal / })[0]).toHaveAccessibleName(second ?? ""));
  });

  it("cria WhatsApp pelo número e permite ocultar, reexibir e excluir o canal", async () => {
    renderPage(<AdminChannelsPage />, "/sao-jose/admin/site/canais", "site/canais");
    fireEvent.click(await screen.findByRole("button", { name: "Novo canal" }));
    fireEvent.click(screen.getByRole("button", { name: "WhatsApp" }));
    fireEvent.change(screen.getByLabelText("Nome do canal"), { target: { value: "WhatsApp pastoral" } });
    fireEvent.change(screen.getByLabelText("Número com DDI e DDD"), { target: { value: "+55 (11) 98888-7777" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar canal" }));
    const edit = { name: "Editar canal WhatsApp pastoral" };
    await screen.findByRole("button", edit);
    const row = () => screen.getByRole("button", edit).closest("li")!;
    async function setVisibility() {
      fireEvent.click(await screen.findByRole("button", edit));
      fireEvent.click(screen.getByRole("switch", { name: "Mostrar no site" }));
      fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Editar canal" })).not.toBeInTheDocument());
    }
    await setVisibility();
    expect(row()).toHaveTextContent("Oculto no site");
    expect(row()).toBe(row().parentElement?.lastElementChild);
    await setVisibility();
    expect(row()).not.toHaveTextContent("Oculto no site");
    fireEvent.click(screen.getByRole("button", edit));
    const editor = within(screen.getByRole("dialog", { name: "Editar canal" }));
    expect(editor.getByRole("link", { name: "Abrir destino (nova aba)" })).toHaveAttribute("href", "https://wa.me/5511988887777");
    expect(within(row()).getByRole("link", { name: "Abrir destino de WhatsApp pastoral em nova aba" })).toHaveAttribute("href", "https://wa.me/5511988887777");
    fireEvent.click(editor.getByRole("button", { name: "Excluir" }));
    fireEvent.click(within(screen.getByRole("alertdialog", { name: "Excluir canal?" })).getByRole("button", { name: "Excluir" }));
    await waitFor(() => expect(screen.queryByRole("button", edit)).not.toBeInTheDocument());
  });

  it("edita a capa sem alterar telefone ou horários", async () => {
    const before = await getTenant("sao-jose");
    renderPage(<AdminHomePage />, "/sao-jose/admin/site/pagina-inicial", "site/pagina-inicial");
    fireEvent.click(await screen.findByRole("button", { name: /Imagem de capa/ }));
    fireEvent.click(screen.getByText("Usar link de imagem"));
    fireEvent.change(screen.getByLabelText("Link da imagem"), { target: { value: "https://example.com/capa.jpg" } });
    fireEvent.click(screen.getByRole("button", { name: "Concluir edição" }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar alterações" }));
    expect(await screen.findByText("Aparência do portal publicada", {}, { timeout: 3_000 })).toBeInTheDocument();
    const after = await getTenant("sao-jose");
    expect(after.homeHeader?.imageUrl).toBe("https://example.com/capa.jpg");
    expect(after.telefone).toBe(before.telefone);
    expect(after.confessionSchedule).toEqual(before.confessionSchedule);
    expect(after.name).toBe(before.name);
  });

  it("reordena destaques com o mesmo fluxo de confirmação dos canais", async () => {
    const getOrder = async () => [...await getTenantBanners("sao-jose")]
      .sort((first, second) => (first.order ?? 0) - (second.order ?? 0))
      .map(item => item.id);
    const original = await getOrder();
    renderPage(<AdminHighlightsPage />, "/sao-jose/admin/site/destaques", "site/destaques");

    async function moveFirstHighlight() {
      fireEvent.click(await screen.findByRole("button", { name: "Reordenar" }));
      expect(screen.queryByRole("button", { name: "Novo destaque" })).not.toBeInTheDocument();
      const [firstHandle] = screen.getAllByRole("button", { name: /Arrastar destaque/ });
      fireEvent.keyDown(firstHandle, { key: "ArrowDown" });
    }

    await moveFirstHighlight();
    expect(await getOrder()).toEqual(original);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("button", { name: /Arrastar destaque/ })).not.toBeInTheDocument();
    expect(await getOrder()).toEqual(original);

    await moveFirstHighlight();
    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));
    await screen.findByRole("button", { name: "Novo destaque" });
    expect(await getOrder()).toEqual([original[1], original[0], ...original.slice(2)]);
  });

  it("valida o destino do canal e mantém as escolhas locais na prévia", async () => {
    renderPage(<AdminChannelsPage />, "/sao-jose/admin/site/canais", "site/canais");
    fireEvent.click(await screen.findByRole("button", { name: "Novo canal" }));
    fireEvent.click(screen.getByRole("button", { name: "Link personalizado" }));
    fireEvent.change(screen.getByLabelText("Nome do canal"), { target: { value: "Canal inválido" } });
    fireEvent.change(screen.getByLabelText("Destino"), { target: { value: "javascript:alert(1)" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar canal" }));
    expect(screen.getByText("Informe um destino válido para este canal.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Destino"), { target: { value: "https://exemplo.org/canal" } });
    fireEvent.click(screen.getByRole("button", { name: /Aparência/ }));
    fireEvent.click(screen.getByRole("button", { name: "Preenchido" }));
    const preview = screen.getByRole("complementary", { name: "Prévia do canal" });
    expect(within(preview).getByText("Canal inválido")).toBeInTheDocument();
    expect(within(preview).getByText("exemplo.org")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preenchido" })).toHaveAttribute("aria-pressed", "true");
  });

  it("oferece criação no estado vazio e mantém o rascunho quando o servidor falha", async () => {
    server.use(
      http.get(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/links`, () => HttpResponse.json([])),
      http.post(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/links`, () => HttpResponse.json({ code: "ERROR" }, { status: 500 }), { once: true }),
    );
    renderPage(<AdminChannelsPage />, "/sao-jose/admin/site/canais", "site/canais");
    expect(await screen.findByText("Adicione o primeiro canal da paróquia.")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Novo canal" }));
    fireEvent.click(screen.getByRole("button", { name: "Link personalizado" }));
    const dialog = screen.getByRole("dialog", { name: "Novo canal personalizado" });
    fireEvent.change(within(dialog).getByLabelText("Nome do canal"), { target: { value: "Contato" } });
    fireEvent.change(within(dialog).getByLabelText("Destino"), { target: { value: "mailto:secretaria@example.org" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Criar canal" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Não foi possível salvar o canal. Seus dados foram mantidos. Tente novamente.");
    expect(within(dialog).getByLabelText("Nome do canal")).toHaveValue("Contato");
    expect(within(dialog).getByLabelText("Destino")).toHaveValue("mailto:secretaria@example.org");
    expect(within(dialog).getByRole("button", { name: "Criar canal" })).toBeEnabled();

    server.resetHandlers();
    fireEvent.click(within(dialog).getByRole("button", { name: "Criar canal" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Novo canal personalizado" })).not.toBeInTheDocument());
    expect(await screen.findByRole("button", { name: "Editar canal Contato" })).toBeInTheDocument();
    expect((await getAdminTenantLinks("sao-jose")).filter(link => link.title === "Contato").map(link => link.url))
      .toEqual(["mailto:secretaria@example.org"]);
  });

  it("carrega identidade e horários existentes para edição", async () => {
    const original = await getTenant("sao-jose");
    const parish = renderPage(<AdminParishPage />, "/sao-jose/admin/paroquia/dados", "paroquia/dados");
    expect(await screen.findByLabelText("Nome oficial")).toHaveValue("Paróquia Santo Antônio de Pádua");
    expect(screen.getByText("Tudo salvo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Salvar alterações" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Cidade/), { target: { value: "Itaitinga Centro" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByText("Alterações publicadas")).toBeInTheDocument();
    expect(await getTenant("sao-jose")).toMatchObject({ cidade: "Itaitinga Centro", confessionSchedule: original.confessionSchedule });
    parish.unmount();

    server.use(http.put(`${baseUrl}/api/v1/admin/tenants/:tenantSlug`, () =>
      HttpResponse.json({ message: "Erro temporário" }, { status: 500 }), { once: true }));
    renderPage(<AdminSchedulesPage />, "/sao-jose/admin/calendario/confissoes", "calendario/confissoes");
    fireEvent.click(await screen.findByRole("button", { name: "Editar Quarta a Sexta" }));
    const dialog = within(screen.getByRole("dialog", { name: "Editar horário" }));
    const period = dialog.getByDisplayValue("Quarta a Sexta");
    fireEvent.change(period, { target: { value: "Quarta a Quinta" } });
    fireEvent.click(dialog.getByRole("button", { name: "Salvar alterações" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("Não foi possível salvar. Suas alterações foram mantidas. Tente novamente.");
    expect(period).toHaveValue("Quarta a Quinta");
    expect((await getTenant("sao-jose")).confessionSchedule).toEqual(original.confessionSchedule);

    fireEvent.click(dialog.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByRole("button", { name: "Editar Quarta a Quinta" })).toBeInTheDocument();
    expect((await getTenant("sao-jose")).confessionSchedule).toEqual(
      original.confessionSchedule?.map(item => item.dayLabel === "Quarta a Sexta" ? { ...item, dayLabel: "Quarta a Quinta" } : item),
    );
    expect((await getTenant("sao-jose")).cidade).toBe("Itaitinga Centro");
    fireEvent.click(screen.getByRole("button", { name: "Novo horário" }));
    expect(within(screen.getByRole("dialog", { name: "Novo horário" })).getByLabelText("Dias ou período")).toHaveValue("");
  });

  it("valida telefone e horários nos respectivos editores", async () => {
    const parish = renderPage(<AdminParishPage />, "/nossa-senhora/admin/paroquia/dados", "paroquia/dados");
    fireEvent.change(await screen.findByLabelText(/Telefone ou WhatsApp/), { target: { value: "119" } });
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
    expect(screen.getByText("Informe um telefone com DDD válido.")).toBeInTheDocument();
    parish.unmount();
    renderPage(<AdminSchedulesPage />, "/nossa-senhora/admin/calendario/confissoes", "calendario/confissoes");
    fireEvent.click(await screen.findByRole("button", { name: "Novo horário" }));
    const dialog = within(screen.getByRole("dialog", { name: "Novo horário" }));
    fireEvent.click(dialog.getByRole("button", { name: "Adicionar horário" }));
    expect(dialog.getByText("Informe os dias ou o período.")).toBeInTheDocument();
    expect(dialog.getByLabelText("Dias ou período")).toHaveAttribute("aria-invalid", "true");
  });

  it("impede salvar um e-mail inválido na paróquia", async () => {
    renderPage(<AdminParishPage />, "/sao-jose/admin/paroquia/dados", "paroquia/dados");
    const email = await screen.findByLabelText(/E-mail/);
    fireEvent.change(email, { target: { value: "contato-invalido" } });
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Informe um e-mail válido.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
  });

  it("mantém alterações de contato quando falha e permite tentar novamente", async () => {
    server.use(http.put(baseUrl + "/api/v1/admin/tenants/:tenantSlug", () => HttpResponse.json({ message: "Erro temporário" }, { status: 500 })));
    renderPage(<AdminParishPage />, "/sao-jose/admin/paroquia/dados", "paroquia/dados");
    const phone = await screen.findByLabelText(/Telefone ou WhatsApp/);
    fireEvent.change(phone, { target: { value: "11977776666" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Suas alterações foram mantidas");
    expect(phone).toHaveValue("(11) 97777-6666");
    server.resetHandlers();
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByText("Alterações publicadas", {}, { timeout: 3_000 })).toBeInTheDocument();
    expect((await getTenant("sao-jose")).telefone).toBe("(11) 97777-6666");
  });

  it("abre cadastro de igreja pelo atalho sem outra seleção", async () => {
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/paroquia/igrejas?action=new", "paroquia/igrejas");
    expect(await screen.findByRole("dialog", { name: "Nova capela" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nome")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Capela do bairro" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByRole("button", { name: "Cadastrar capela" })).toBeDisabled();
    fireEvent.click(screen.getByText("Informar coordenadas manualmente"));
    fireEvent.change(screen.getByLabelText("Latitude"), { target: { value: "-23.55" } });
    fireEvent.change(screen.getByLabelText("Longitude"), { target: { value: "-46.63" } });
    expect(screen.getByRole("button", { name: "Cadastrar capela" })).toBeEnabled();
  });

  it("busca a localização da igreja e marca o resultado escolhido", async () => {
    let searched: URL | undefined;
    server.use(http.get("https://nominatim.openstreetmap.org/search", ({ request }) => {
      searched = new URL(request.url);
      return HttpResponse.json([{ place_id: 42, lat: "-22.9056", lon: "-47.0608", name: "Catedral Metropolitana", display_name: "Catedral Metropolitana, Campinas, SP, Brasil", address: { road: "Praça José Bonifácio", house_number: "100", suburb: "Centro", city: "Campinas", "ISO3166-2-lvl4": "BR-SP" } }]);
    }));
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/paroquia/igrejas?action=new", "paroquia/igrejas");
    fireEvent.change(await screen.findByLabelText("Nome"), { target: { value: "Capela do bairro" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    const search = await screen.findByLabelText("Buscar localização");
    expect(screen.getByRole("button", { name: "Cadastrar capela" })).toBeDisabled();
    fireEvent.change(search, { target: { value: "Catedral Campinas" } });
    fireEvent.keyDown(search, { key: "Enter" });
    expect(screen.getByRole("dialog", { name: "Nova capela" })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: /Catedral Metropolitana/ }, { timeout: 3_000 }));
    expect(searched?.searchParams.get("q")).toBe("Catedral Campinas");
    expect(searched?.searchParams.get("countrycodes")).toBe("br");
    const map = screen.getByRole("dialog", { name: "Marcar local da capela" });
    expect(within(map).getByLabelText("Buscar localização")).toHaveValue("Catedral Campinas");
    expect(within(map).getByText("Praça José Bonifácio, 100 - Centro, Campinas - SP")).toBeInTheDocument();
    fireEvent.click(within(map).getByRole("button", { name: "Voltar ao formulário sem alterar" }));
    expect(screen.getByRole("button", { name: "Cadastrar capela" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retomar marcação no mapa" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar local" }));
    expect(screen.getByText("Local marcado no mapa")).toBeInTheDocument();
    expect(screen.getByLabelText("Endereço exibido no site")).toHaveValue("Praça José Bonifácio, 100 - Centro, Campinas - SP");

    expect(screen.getByRole("button", { name: "Cadastrar capela" })).toBeEnabled();
  });

  it("marca o local no mapa ampliado e volta ao formulário com o ponto confirmado", async () => {
    server.use(http.get("https://nominatim.openstreetmap.org/search", () =>
      HttpResponse.json([{ place_id: 7, lat: "-22.9", lon: "-47.06", name: "Capela do Bairro", display_name: "Capela do Bairro, Campinas", address: { road: "Rua das Flores", house_number: "10", city: "Campinas", "ISO3166-2-lvl4": "BR-SP" } }])));
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/paroquia/igrejas?action=new", "paroquia/igrejas");
    fireEvent.change(await screen.findByLabelText("Nome"), { target: { value: "Capela do bairro" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    const open = await screen.findByRole("button", { name: "Marcar no mapa" });
    fireEvent.click(open);
    const expanded = screen.getByRole("dialog", { name: "Marcar local da capela" });
    expect(within(expanded).getByRole("button", { name: "Voltar ao formulário sem alterar" })).toHaveFocus();
    const search = within(expanded).getByLabelText("Buscar localização");
    fireEvent.change(search, { target: { value: "Capela do Bairro" } });
    fireEvent.keyDown(search, { key: "Enter" });
    fireEvent.click(await within(expanded).findByRole("button", { name: /Capela do Bairro/ }, { timeout: 3_000 }));
    expect(within(expanded).getByText("Rua das Flores, 10, Campinas - SP")).toBeInTheDocument();
    fireEvent.click(within(expanded).getByRole("button", { name: "Confirmar local" }));

    expect(screen.queryByRole("dialog", { name: "Marcar local da capela" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Nova capela" })).toBeInTheDocument();
    expect(screen.getByText("Local marcado no mapa")).toBeInTheDocument();
    expect(screen.getByLabelText("Endereço exibido no site")).toHaveValue("Rua das Flores, 10, Campinas - SP");
    await waitFor(() => expect(screen.getByLabelText("Endereço exibido no site")).toHaveFocus());
  });

  it("cancela o mapa ampliado com Escape sem fechar o formulário", async () => {
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/paroquia/igrejas?action=new", "paroquia/igrejas");
    fireEvent.change(await screen.findByLabelText("Nome"), { target: { value: "Capela do bairro" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(await screen.findByRole("button", { name: "Marcar no mapa" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Marcar local da capela" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Nova capela" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cadastrar capela" })).toBeDisabled();
  });

  it("explica quando a busca de localização não encontra nada", async () => {
    server.use(http.get("https://nominatim.openstreetmap.org/search", () => HttpResponse.json([])));
    renderPage(<AdminChurchesPage />, "/sao-jose/admin/paroquia/igrejas?action=new", "paroquia/igrejas");
    fireEvent.change(await screen.findByLabelText("Nome"), { target: { value: "Capela do bairro" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    const search = await screen.findByLabelText("Buscar localização");
    fireEvent.change(search, { target: { value: "lugar inexistente" } });
    fireEvent.click(screen.getByRole("button", { name: "Buscar endereço" }));
    expect(await screen.findByText(/Não encontramos esse endereço/, {}, { timeout: 3_000 })).toBeInTheDocument();
  });

  it("abre publicação de destaque pelo atalho", async () => {
    renderPage(<AdminHighlightsPage />, "/sao-jose/admin/site/destaques?action=new", "site/destaques");
    expect(await screen.findByRole("dialog", { name: "Novo destaque" })).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("");
  });

  it("salva rascunho no painel e só o disponibiliza no site ao publicar", async () => {
    renderPage(<AdminHighlightsPage />, "/sao-jose/admin/site/destaques?action=new", "site/destaques");
    const editor = within(await screen.findByRole("dialog", { name: "Novo destaque" }));
    fireEvent.change(editor.getByLabelText("Título"), { target: { value: "Aviso em revisão" } });
    fireEvent.click(editor.getByRole("button", { name: "Salvar rascunho" }));
    const item = await screen.findByRole("article", { name: "Aviso em revisão" });
    expect(within(item).getAllByText("Rascunho").length).toBeGreaterThan(0);
    const filters = within(screen.getByRole("group", { name: "Filtrar por publicação" }));
    fireEvent.click(filters.getByRole("button", { name: /Publicados/ }));
    expect(screen.queryByRole("article", { name: "Aviso em revisão" })).not.toBeInTheDocument();
    fireEvent.click(filters.getByRole("button", { name: /Rascunhos/ }));
    expect(screen.getByRole("article", { name: "Aviso em revisão" })).toBeInTheDocument();
    expect((await getTenantBanners("sao-jose")).some(banner => banner.titulo === "Aviso em revisão")).toBe(false);
    fireEvent.click(within(screen.getByRole("article", { name: "Aviso em revisão" })).getByRole("button", { name: "Editar destaque Aviso em revisão" }));
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Editar destaque" })).getByRole("button", { name: "Publicar" }));
    await waitFor(async () => expect((await getTenantBanners("sao-jose")).some(banner => banner.titulo === "Aviso em revisão")).toBe(true));
  });

  it("valida o destino do destaque antes de publicar e permite corrigir", async () => {
    const before = await getTenantBanners("sao-jose");
    server.use(http.post(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/banners`, () =>
      HttpResponse.json({ message: "Erro temporário" }, { status: 500 }), { once: true }));
    renderPage(<AdminHighlightsPage />, "/sao-jose/admin/site/destaques", "site/destaques");
    render(<AppToaster />);
    fireEvent.click((await screen.findAllByRole("button", { name: "Novo destaque" }))[0]);
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Encontro da comunidade" } });
    const destination = screen.getByLabelText(/Para onde o destaque leva/);
    fireEvent.change(destination, { target: { value: "javascript:alert(1)" } });
    expect(destination).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Use um endereço que comece com https:// ou http://.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(screen.getByRole("dialog", { name: "Novo destaque" })).toBeInTheDocument();
    fireEvent.change(destination, { target: { value: "https://example.com/encontro" } });
    expect(destination).toHaveAttribute("aria-invalid", "false");
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    const dialog = within(screen.getByRole("dialog", { name: "Novo destaque" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("Não foi possível salvar o destaque. Seus dados foram mantidos. Tente novamente.");
    expect(destination).toHaveValue("https://example.com/encontro");
    expect(dialog.getByLabelText("Título")).toHaveValue("Encontro da comunidade");
    expect(await getTenantBanners("sao-jose")).toEqual(before);

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByText("Destaque publicado")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Novo destaque" })).not.toBeInTheDocument();
    expect(await screen.findByRole("article", { name: "Encontro da comunidade" })).toBeInTheDocument();
    expect((await getTenantBanners("sao-jose")).filter(item => item.titulo === "Encontro da comunidade").map(item => item.link))
      .toEqual(["https://example.com/encontro"]);
  });

  it("personaliza o degradê mesmo com foto e publica os dois juntos", async () => {
    renderPage(<AdminHighlightsPage />, "/sao-jose/admin/site/destaques?action=new", "site/destaques");
    const dialog = within(await screen.findByRole("dialog", { name: "Novo destaque" }));
    fireEvent.change(dialog.getByLabelText("Título"), { target: { value: "Destaque com foto e degradê" } });
    fireEvent.change(dialog.getByLabelText(/URL da imagem/), { target: { value: "https://example.com/foto.jpg" } });
    fireEvent.click(dialog.getByRole("button", { name: "Voltar à aparência clássica" }));
    fireEvent.click(dialog.getByRole("button", { name: "Azul" }));
    fireEvent.click(dialog.getByText("Degradê personalizado"));
    expect(dialog.getByLabelText("Cor inicial")).toHaveValue("#0369a1");
    fireEvent.change(dialog.getByLabelText("Cor inicial"), { target: { value: "#36584e" } });
    expect(dialog.getByRole("button", { name: "Azul" })).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(dialog.getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Novo destaque" })).not.toBeInTheDocument());
    const banner = (await getTenantBanners("sao-jose")).find((item) => item.titulo === "Destaque com foto e degradê");
    expect(banner).toMatchObject({ bgImg: "https://example.com/foto.jpg", bgColor: "linear-gradient(135deg, #36584e, #164e63)" });
  });


  it("publica a composição visual e recupera os ajustes ao reabrir o destaque", async () => {
    renderPage(<AdminHighlightsPage />, "/sao-jose/admin/site/destaques?action=new", "site/destaques");
    const form = await screen.findByRole("dialog", { name: "Novo destaque" });
    const dialog = within(form);
    fireEvent.change(dialog.getByLabelText("Título"), { target: { value: "Cerco de Jericó" } });
    fireEvent.change(dialog.getByLabelText(/URL da imagem/), { target: { value: "https://example.com/cerco.jpg" } });
    fireEvent.click(dialog.getByRole("button", { name: "Cinematográfico" }));
    fireEvent.click(dialog.getByRole("button", { name: "Azul petróleo" }));
    fireEvent.change(dialog.getByLabelText("Estilo do degradê"), { target: { value: "transparent" } });
    fireEvent.click(dialog.getByText("Personalização avançada"));
    fireEvent.change(dialog.getByLabelText(/Ponto focal horizontal/), { target: { value: "27" } });
    fireEvent.change(dialog.getByLabelText("Direção do degradê"), { target: { value: "radial" } });
    fireEvent.click(dialog.getByRole("button", { name: "Desktop" }));
    expect(form.querySelector("aside [data-banner-model]")).toHaveAttribute("data-banner-model", "cinematic");
    fireEvent.click(dialog.getByLabelText("Simular sem foto"));
    expect(form.querySelector("aside [data-banner-model]")).toHaveAttribute("data-photo", "false");
    fireEvent.click(dialog.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(form).not.toBeInTheDocument());
    const saved = (await getTenantBanners("sao-jose")).find((item) => item.titulo === "Cerco de Jericó");
    expect(saved).toMatchObject({
      bgImg: "https://example.com/cerco.jpg",
      visual: { version: 1, model: "cinematic", palette: "petrol", image: { x: 27 }, gradient: { style: "transparent", direction: "radial" } },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Editar destaque Cerco de Jericó" }));
    const reopened = within(await screen.findByRole("dialog", { name: "Editar destaque" }));
    expect(reopened.getByRole("button", { name: "Cinematográfico" })).toHaveAttribute("aria-pressed", "true");
    expect(reopened.getByLabelText("Estilo do degradê")).toHaveValue("transparent");
    fireEvent.click(reopened.getByRole("button", { name: "Restaurar padrão do modelo" }));
    expect(reopened.getByLabelText("Estilo do degradê")).toHaveValue("cinematic");
    expect(reopened.getByLabelText(/URL da imagem/)).toHaveValue("https://example.com/cerco.jpg");
  });

  it("orienta a edição do destaque e oferece acesso rápido à prévia no celular", async () => {
    const previousDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: scrollIntoView });
    try {
      renderPage(<AdminHighlightsPage />, "/sao-jose/admin/site/destaques", "site/destaques");
      fireEvent.click(await screen.findByRole("button", { name: "Editar destaque Festa do Padroeiro" }));
      expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
      expect(screen.getByText("Faça uma alteração para habilitar o salvamento.")).toBeInTheDocument();
      expect(screen.getByText("Cole o endereço público da imagem, começando com http:// ou https://. O degradê escolhido aparece junto à foto.")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Aparência" }));
      expect(screen.getByRole("heading", { name: "Aparência" })).toHaveFocus();
      fireEvent.click(screen.getByRole("button", { name: "Azul" }));
      expect(screen.getByRole("button", { name: "Azul" })).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeEnabled();
      expect(screen.queryByText("Faça uma alteração para habilitar o salvamento.")).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Ver prévia" }));
      expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
      expect(screen.getByRole("heading", { name: "Prévia do destaque" })).toHaveFocus();
    } finally {
      if (previousDescriptor) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", previousDescriptor);
      else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
    }
  });

});

function renderPage(element: React.ReactNode, path: string, route: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={[path]}><Routes><Route path={`/:tenantSlug/admin/${route}`} element={element} /></Routes></MemoryRouter></QueryClientProvider>);
}
