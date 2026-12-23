import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { setupServer } from "msw/node";
import { createMemoryRouter, Link, MemoryRouter, Route, RouterProvider, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { handlers } from "../../mocks/handlers";
import { AdminCalendarPage } from "./AdminCalendarPage";

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => sessionStorage.removeItem("paroquial-admin-calendar-view"));
afterEach(() => { server.resetHandlers(); vi.restoreAllMocks(); });

describe("AdminCalendarPage", () => {
  it("não reutiliza a programação da paróquia anterior enquanto carrega outro painel", async () => {
    let release = () => {};
    const waiting = new Promise<void>(resolve => { release = resolve; });
    server.use(http.get("*/api/v1/admin/tenants/:tenant/events", async ({ params }) => {
      const tenant = String(params.tenant);
      if (tenant === "nossa-senhora") await waiting;
      return HttpResponse.json([{
        id: tenant, sourceId: tenant, occurrenceId: tenant, tenantSlug: tenant,
        title: tenant === "sao-jose" ? "Programação de São José" : "Programação de Nossa Senhora",
        start: "2026-08-03T18:00:00", type: "missa", repeat: "none", repeatWeekdays: [],
      }]);
    }));
    renderPage("/sao-jose/admin/calendario?date=2026-08-03");
    try {
      expect(await screen.findByRole("button", { name: "Editar Programação de São José" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("link", { name: "Trocar paróquia" }));
      expect(screen.queryByRole("button", { name: "Editar Programação de São José" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Editar Programação de Nossa Senhora" })).not.toBeInTheDocument();
    } finally { release(); }
    expect(await screen.findByRole("button", { name: "Editar Programação de Nossa Senhora" })).toBeInTheDocument();
  });

  it('opens the dashboard occurrence directly and does not reopen after closing', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', () => HttpResponse.json([
      { id: 'series', sourceId: 'series', occurrenceId: 'series-202608031800', tenantSlug: 'sao-jose', title: 'Compromisso do painel', start: '2026-08-03T18:00:00', end: '2026-08-03T19:00:00', type: 'missa', repeat: 'weekly', repeatUntil: '2026-12-31', repeatWeekdays: [1] },
    ])));
    renderPage('/sao-jose/admin/calendario?date=2026-08-03&event=series-202608031800');
    expect(await screen.findByRole('dialog', { name: 'Editar evento' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar formulário' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar evento' })).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Editar Compromisso do painel' })).toBeInTheDocument();
  });

  it('explains a stale occurrence link without opening an unrelated event', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', () => HttpResponse.json([])));
    renderPage('/sao-jose/admin/calendario?date=2026-08-03&event=deleted-occurrence');
    expect(await screen.findByText('Este compromisso não está mais disponível. Confira a programação abaixo.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Editar evento' })).not.toBeInTheDocument();
  });
  it('seleciona o dia no calendário, exibe os eventos daquela data e pré-preenche Novo evento', async () => {
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', () => HttpResponse.json([
      { id: 'monday', sourceId: 'monday', occurrenceId: 'monday', tenantSlug: 'sao-jose', title: 'Evento de segunda', start: '2026-08-03T09:00:00', type: 'missa', repeat: 'none', repeatWeekdays: [] },
      { id: 'sunday', sourceId: 'sunday', occurrenceId: 'sunday', tenantSlug: 'sao-jose', title: 'Evento de domingo', start: '2026-08-09T09:00:00', type: 'missa', repeat: 'none', repeatWeekdays: [] },
    ])));
    renderPage('/sao-jose/admin/calendario?date=2026-08-03');
    expect(await screen.findByRole('button', { name: 'Editar Evento de segunda' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar Evento de domingo' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Mês' }));
    const monthGrid = screen.getByRole('grid', { name: 'Calendário mensal' });
    fireEvent.click(within(monthGrid).getByRole('button', { name: /domingo, 9 de agosto de 2026/i }));

    expect(await screen.findByRole('heading', { name: /Domingo, 9 de agosto/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Editar Evento de domingo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar Evento de segunda' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Novo evento' }));
    expect(await screen.findByLabelText('Data')).toHaveValue('2026-08-09');
  });

  it('não foca automaticamente o local personalizado ao abrir uma edição mobile', async () => {
    const matchMedia = window.matchMedia;
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ ...matchMedia(query), matches: query === '(max-width: 767px)' }));
    server.use(http.get('*/api/v1/admin/tenants/:tenant/events', () => HttpResponse.json([
      { id: 'custom', sourceId: 'custom', occurrenceId: 'custom', tenantSlug: 'sao-jose', title: 'Encontro no salão', location: 'Salão da comunidade', start: '2026-08-03T09:00:00', type: 'encontro', repeat: 'none', repeatWeekdays: [] },
    ])));
    renderPage('/sao-jose/admin/calendario?date=2026-08-03');
    const edit = await screen.findByRole('button', { name: 'Editar Encontro no salão' });
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    fireEvent.click(edit);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Fechar formulário' })).toHaveFocus());
    const location = screen.getByLabelText('Nome do local');
    expect(location).toHaveValue('Salão da comunidade');
    expect(focus.mock.contexts).not.toContain(location);
  });

  it('atualiza a mesma notificação após excluir', async () => {
    server.use(http.delete('*/api/v1/admin/tenants/:tenant/events/:id', () => new HttpResponse(null, { status: 204 })));
    vi.spyOn(toast, 'loading').mockReturnValue('delete-toast');
    const success = vi.spyOn(toast, 'success').mockReturnValue('delete-toast');
    renderPage();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Mais ações: Terço dos Homens' }))[0]);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir Terço dos Homens' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(success).toHaveBeenCalledWith('Evento excluído', expect.objectContaining({ id: 'delete-toast', description: 'Terço dos Homens' })));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('mostra o erro e mantém a confirmação para tentar novamente', async () => {
    server.use(http.delete('*/api/v1/admin/tenants/:tenant/events/:id', () => HttpResponse.json({ message: 'Falha' }, { status: 500 })));
    vi.spyOn(toast, 'loading').mockReturnValue('failed-delete');
    const dismiss = vi.spyOn(toast, 'dismiss');
    renderPage();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Mais ações: Terço dos Homens' }))[0]);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir Terço dos Homens' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' }));
    await screen.findByText('Não foi possível excluir. Tente novamente.');
    expect(dismiss).toHaveBeenCalledWith('failed-delete');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Excluir' })).toBeEnabled();
  });

  it("abre o formulário organizado com as igrejas cadastradas", async () => {
    renderPage();

    const mobileCreate = await screen.findByRole("button", { name: "Novo evento" });
    expect(mobileCreate).toHaveAccessibleName("Novo evento");
    mobileCreate.focus();
    fireEvent.click(mobileCreate);

    const formDialog = await screen.findByRole("dialog", { name: "Novo evento" });
    await waitFor(() =>
      expect(formDialog).toContainElement(document.activeElement as HTMLElement),
    );
    expect(screen.getByRole("heading", { name: "Informações principais" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Data e horário" })).toBeInTheDocument();
    expect(within(formDialog).getByRole("radio", { name: "Missa" })).toBeChecked();
    fireEvent.change(within(formDialog).getByLabelText("Título"), { target: { value: "Santa Missa" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(await screen.findByRole("button", { name: "Igreja ou espaço: Local a definir" }));
    const locationDialog = screen.getByRole("dialog", { name: "Igreja ou espaço" });
    expect(await within(locationDialog).findByRole("option", { name: "Igreja Matriz São José" })).toBeInTheDocument();
    const lastLocationOption = within(
      within(locationDialog).getByRole("option", { name: "Outro local..." }),
    ).getByRole("button");
    const closeLocation = within(locationDialog).getByRole("button", { name: "Fechar" });
    lastLocationOption.focus();
    fireEvent.keyDown(lastLocationOption, { key: "Tab" });
    expect(closeLocation).toHaveFocus();
    fireEvent.click(closeLocation);

    const submit = screen.getByRole("button", { name: "Criar evento" });
    const close = screen.getByRole("button", { name: "Fechar formulário" });
    submit.focus();
    fireEvent.keyDown(submit, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.click(close);
    fireEvent.click(within(screen.getByRole("alertdialog", { name: "Descartar alterações?" })).getByRole("button", { name: "Descartar e sair" }));
    expect(await screen.findByRole("button", { name: "Novo evento" })).toHaveFocus();
  });

  it("abre um novo evento a partir da ação informada na URL", async () => {
    renderPage("/sao-jose/admin/calendario?date=2026-08-06&action=new");

    expect(await screen.findByRole("heading", { name: "Novo evento" })).toBeInTheDocument();
    expect(screen.getByLabelText("Data")).toHaveValue("2026-08-06");
    fireEvent.click(screen.getByRole("button", { name: "Fechar formulário" }));
    expect(await screen.findByRole("button", { name: "Novo evento" })).toHaveFocus();
  });

  it("normaliza a data do onboarding e retorna após criar a missa sem bloquear a navegação", async () => {
    server.use(http.post('*/api/v1/admin/tenants/:tenant/events', async ({ request }) => {
      const body = await request.json() as Record<string, unknown>;
      return HttpResponse.json({ ...body, id: 'created', sourceId: 'created', occurrenceId: 'created', tenantSlug: 'sao-jose', repeatWeekdays: [] }, { status: 201 });
    }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const router = createMemoryRouter([
      { path: '/:tenantSlug/admin/calendario', element: <AdminCalendarPage /> },
      { path: '/:tenantSlug/admin', element: <h1>Primeiros passos</h1> },
    ], { initialEntries: ['/sao-jose/admin/calendario?action=new&inicio=agenda'] });
    render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
    fireEvent.change(await screen.findByLabelText('Título'), { target: { value: 'Santa Missa' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.queryByRole('alertdialog', { name: 'Descartar alterações?' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Criar evento' }));
    expect(await screen.findByRole('heading', { name: 'Primeiros passos' })).toBeVisible();
  });

  it("mantém o rascunho do evento quando o fechamento é cancelado", async () => {
    renderPage("/sao-jose/admin/calendario?date=2026-08-06&action=new");
    const title = await screen.findByLabelText("Título");
    fireEvent.change(title, { target: { value: "Celebração de teste" } });
    fireEvent.click(screen.getByRole("button", { name: "Fechar formulário" }));
    expect(title).toHaveValue("Celebração de teste");
    fireEvent.click(within(screen.getByRole("alertdialog", { name: "Descartar alterações?" })).getByRole("button", { name: "Continuar editando" }));
    expect(title).toHaveValue("Celebração de teste");
    fireEvent.click(screen.getByRole("button", { name: "Fechar formulário" }));
    fireEvent.click(within(screen.getByRole("alertdialog", { name: "Descartar alterações?" })).getByRole("button", { name: "Descartar e sair" }));
    expect(screen.queryByRole("dialog", { name: "Novo evento" })).not.toBeInTheDocument();
  });

  it("permite iniciar uma cópia a partir da lista administrativa", async () => {
    renderPage();

    fireEvent.click((await screen.findAllByRole("button", { name: "Mais ações: Terço dos Homens" }))[0]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Duplicar Terço dos Homens" }));

    expect(await screen.findByRole("heading", { name: "Duplicar evento" })).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Terço dos Homens");
    expect(screen.getByRole("button", { name: "Criar cópia" })).toBeInTheDocument();
  });

  it("mantém edição visível e exclusão no menu do evento", async () => {
    server.use(http.get("*/api/v1/admin/tenants/:tenant/events", () => HttpResponse.json([{
      id: "missa-unica", sourceId: "missa-unica", occurrenceId: "missa-unica", tenantSlug: "sao-jose",
      title: "Santa Missa", start: "2026-08-03T18:00:00", type: "missa", repeat: "none", repeatWeekdays: [],
    }])));
    renderPage("/sao-jose/admin/calendario?date=2026-08-03");

    fireEvent.click(await screen.findByRole("button", { name: "Editar Santa Missa" }));
    expect(await screen.findByRole("heading", { name: "Editar evento" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar formulário" }));

    fireEvent.click(screen.getByRole("button", { name: "Mais ações: Santa Missa" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Excluir Santa Missa" }));
    const deleteDialog = screen.getByRole("alertdialog", { name: "Excluir evento?" });
    expect(deleteDialog).toBeInTheDocument();
    expect(screen.getByText(/Esta ação não poderá ser desfeita/i)).toBeInTheDocument();
    const confirmDelete = within(deleteDialog).getByRole("button", { name: "Excluir" });
    const closeDelete = within(deleteDialog).getByRole("button", { name: "Cancelar" });
    confirmDelete.focus();
    fireEvent.keyDown(confirmDelete, { key: "Tab" });
    expect(closeDelete).toHaveFocus();
  });

  it("alterna entre semana e mês no seletor da agenda e filtra eventos do dia como na agenda pública", async () => {
    renderPage();

    const weekGrid = screen.getByRole("grid", { name: "Calendário semanal" });
    expect(weekGrid).toBeInTheDocument();
    const monthToggle = screen.getByRole("button", { name: "Mês" });
    expect(monthToggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(monthToggle);
    expect(monthToggle).toHaveAttribute("aria-pressed", "true");
    const monthGrid = screen.getByRole("grid", { name: "Calendário mensal" });
    const selectedButton = within(monthGrid).getByRole("button", { name: /selecionado/i });
    selectedButton.focus();
    fireEvent.keyDown(selectedButton, { key: "ArrowRight" });
    expect(monthGrid).toContainElement(document.activeElement as HTMLElement);

    const filterButton = await screen.findByRole("button", { name: "Filtrar" });
    fireEvent.click(filterButton);
    fireEvent.change(screen.getByRole("combobox", { name: "Tipo de evento" }), { target: { value: "encontro" } });
    expect(screen.getByRole("button", { name: "Editar Terço dos Homens" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Local" }), { target: { value: "Capela N. Sra. de Fátima, Ponta da Serra" } });
    expect(screen.getByText("Nenhum evento com estes filtros")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByRole("button", { name: "Filtrar" })).toHaveFocus();
  });

  it("abre Novo evento instantaneamente e avança para escolher o local antes de salvar", async () => {
    let postCount = 0;
    server.use(http.post('*/api/v1/admin/tenants/:tenant/events', async ({ request }) => {
      postCount += 1;
      const body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({ ...body, id: 'created', sourceId: 'created', occurrenceId: 'created', tenantSlug: 'sao-jose', repeatWeekdays: [] }, { status: 201 });
    }));
    renderPage("/sao-jose/admin/calendario?date=2026-08-05");

    fireEvent.click(await screen.findByRole("button", { name: "Novo evento" }));
    expect(screen.queryByText("Carregando formulário…")).not.toBeInTheDocument();
    const dialog = screen.getByRole("dialog", { name: "Novo evento" });
    fireEvent.change(within(dialog).getByLabelText("Título"), { target: { value: "Missa das famílias" } });

    // Nem clique em Continuar nem submit implícito (Enter) na etapa 1 devem salvar antes da etapa 2.
    fireEvent.submit(dialog.querySelector("form")!);
    expect(postCount).toBe(0);
    expect(screen.getByRole("button", { name: "Igreja ou espaço: Local a definir" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(postCount).toBe(0);
    expect(screen.getByRole("button", { name: "Igreja ou espaço: Local a definir" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Criar evento" }));
    await waitFor(() => expect(postCount).toBe(1));
  });

  it("envia repetição semanal com os dias escolhidos e mostra o resumo", async () => {
    let body: Record<string, unknown> | undefined;
    server.use(http.post('*/api/v1/admin/tenants/:tenant/events', async ({ request }) => {
      body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({ ...body, id: 'new', sourceId: 'new', occurrenceId: 'new', tenantSlug: 'sao-jose', repeatWeekdays: body.repeatWeekdays ?? [] }, { status: 201 });
    }));
    renderPage("/sao-jose/admin/calendario?date=2026-08-05&action=new");
    fireEvent.change(await screen.findByLabelText("Título"), { target: { value: "Grupo de oração" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(await screen.findByRole("radio", { name: "Semanal" }));
    // 05/08/2026 é quarta-feira: já vem marcada.
    expect(screen.getByRole("checkbox", { name: "quarta-feira" })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "sexta-feira" }));
    fireEvent.click(screen.getByRole("button", { name: "Escolher data" }));
    fireEvent.change(screen.getByLabelText("Repetir até"), { target: { value: "2026-08-31" } });
    expect(screen.getByTestId("recurrence-summary")).toHaveTextContent("8 ocorrências · às quartas e sextas às 18:00 até 31/08/2026.");

    fireEvent.click(screen.getByRole("button", { name: "Criar evento" }));
    await waitFor(() => expect(body).toBeDefined());
    expect(body).toMatchObject({ title: "Grupo de oração", repeat: "weekly", repeatWeekdays: [3, 5], repeatUntil: "2026-08-31", start: "2026-08-05T18:00:00", end: "2026-08-05T19:00:00" });
  });

  it("exige ao menos um dia na repetição semanal", async () => {
    renderPage("/sao-jose/admin/calendario?date=2026-08-05&action=new");
    fireEvent.change(await screen.findByLabelText("Título"), { target: { value: "Grupo de oração" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(await screen.findByRole("radio", { name: "Semanal" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "quarta-feira" }));
    fireEvent.click(screen.getByRole("button", { name: "Escolher data" }));
    fireEvent.change(screen.getByLabelText("Repetir até"), { target: { value: "2026-08-31" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar evento" }));
    expect(await screen.findByText("Escolha pelo menos um dia.")).toBeInTheDocument();
  });

  it("mantém a duração ao mudar o início", async () => {
    renderPage("/sao-jose/admin/calendario?date=2026-08-05&action=new");
    const start = await screen.findByLabelText("Início");
    fireEvent.change(start, { target: { value: "19:30" } });
    expect(screen.getByLabelText(/Término/)).toHaveValue("20:30");
    expect(screen.getByText("Duração: 1h")).toBeInTheDocument();
  });

  it("mostra erros de validação do servidor junto ao campo e mantém o rascunho", async () => {
    server.use(http.post('*/api/v1/admin/tenants/:tenant/events', () =>
      HttpResponse.json({ code: 'VALIDATION_ERROR', message: 'Dados inválidos', fields: { title: ['Título já usado nesta data.'] } }, { status: 422 })));
    vi.spyOn(toast, 'error').mockReturnValue('x');
    renderPage("/sao-jose/admin/calendario?date=2026-08-05&action=new");
    const title = await screen.findByLabelText("Título", {}, { timeout: 5000 });
    fireEvent.change(title, { target: { value: "Missa repetida" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(await screen.findByRole("button", { name: "Criar evento" }));
    await waitFor(() => expect(screen.getByText("Título já usado nesta data.")).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.getByRole("alert")).toHaveTextContent("Revise os campos indicados");
    expect(title).toHaveValue("Missa repetida");
    expect(title).toHaveAccessibleName("Título");
    expect(title).toHaveAccessibleDescription("Título já usado nesta data.");
    await waitFor(() => expect(title).toHaveFocus());
  });

  it("só habilita salvar a edição depois de uma alteração", async () => {
    renderPage();
    fireEvent.click((await screen.findAllByRole("button", { name: "Editar Terço dos Homens" }))[0]);
    const save = await screen.findByRole("button", { name: "Salvar alterações" });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Terço dos Homens e Mulheres" } });
    await waitFor(() => expect(save).toBeEnabled());
    expect(save).not.toHaveAccessibleDescription();
  });

  it("explicita o alcance de salvar ou excluir uma série recorrente", async () => {
    renderPage("/sao-jose/admin/calendario?date=2026-08-09");
    const edits = await screen.findAllByRole("button", { name: "Editar Santa Missa" });
    const recurring = edits.find(button => button.closest("article")?.textContent?.includes("Semanal"));
    expect(recurring).toBeDefined();
    fireEvent.click(recurring!);

    const save = await screen.findByRole("button", { name: "Salvar série" });
    expect(save).toHaveAccessibleDescription(/toda a série.*Ocorrências anteriores/);

    fireEvent.click(screen.getByRole("button", { name: "Excluir série" }));
    const dialog = screen.getByRole("alertdialog", { name: "Excluir série?" });
    expect(dialog).toHaveAccessibleDescription(/Todas as ocorrências desta série/);
    expect(within(dialog).getByRole("button", { name: "Excluir série" })).toBeEnabled();
    expect(within(dialog).getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it("mantém editar visível e duplicar nas ações do mesmo evento", async () => {
    renderPage();

    const edit = await screen.findAllByRole("button", { name: "Editar Santa Missa" });
    const more = within(edit[0].closest("article")!).getByRole("button", { name: "Mais ações: Santa Missa" });
    fireEvent.click(more);
    expect(screen.getByRole("menuitem", { name: "Duplicar Santa Missa" })).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Novo evento" })).toBeInTheDocument();
    fireEvent.click(edit[0]);
    expect(await screen.findByRole("dialog", { name: "Editar evento" })).toBeInTheDocument();
  });
});

function renderPage(path = "/sao-jose/admin/calendario") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Link to="/nossa-senhora/admin/calendario?date=2026-08-03">Trocar paróquia</Link>
        <Routes><Route path="/:tenantSlug/admin/calendario" element={<AdminCalendarPage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
