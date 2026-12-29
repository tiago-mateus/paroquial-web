import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createMemoryRouter, Link, MemoryRouter, Route, RouterProvider, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { handlers } from "../../mocks/handlers";
import { baseUrl } from "../../mocks/utils";
import type { UpsertChurchRequest } from "../../shared/api/churches";
import type { AdminChurchesMapProps } from "./AdminChurchesMap";
import { AdminChurchesPage } from "./AdminChurchesPage";

vi.mock("./AdminChurchesMap", () => ({
  AdminChurchesMap: ({ churches, onSelect }: AdminChurchesMapProps) => <div aria-label="Mapa de igrejas">
    {churches[0] ? <button type="button" onClick={() => onSelect(churches[0])}>Selecionar marcador</button> : null}
  </div>,
}));

const server = setupServer(http.get("https://nominatim.openstreetmap.org/reverse", () => HttpResponse.json({ error: "Endereço não encontrado" })), ...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/sao-jose/admin/paroquia/igrejas"]}>
    <Link to="/outra-paroquia/admin/paroquia/igrejas">Trocar paróquia</Link>
    <Routes><Route path="/:tenantSlug/admin/paroquia/igrejas" element={<AdminChurchesPage />} /></Routes>
  </MemoryRouter></QueryClientProvider>);
}

describe("cadastro de igrejas pelo mapa", () => {
  it("usa o nome na busca e só aplica as coordenadas depois de confirmar o pino", async () => {
    renderPage();
    openLocation();
    const search = screen.getByRole("searchbox", { name: "Buscar localização" });
    expect(search).toHaveDisplayValue(/^Capela do bairro/);
    const maps = screen.getByRole<HTMLAnchorElement>("link", { name: "Procurar no Google Maps" });
    expect(new URL(maps.href).searchParams.get("query")).toBe(search.getAttribute("value"));
    fireEvent.change(search, { target: { value: "-91, -47" } });
    expect(screen.getByRole("button", { name: "Ver no mapa" })).toBeDisabled();
    fireEvent.change(search, { target: { value: "-22.9056, -47.0608" } });
    expect(screen.queryByRole("link", { name: "Procurar no Google Maps" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver no mapa" }));
    expect(screen.getByLabelText("Latitude")).toHaveValue(null);
    const map = await screen.findByRole("dialog", { name: /Marcar local/ });
    expect(within(map).getByText("-22.905600, -47.060800")).toBeInTheDocument();
    fireEvent.click(within(map).getByRole("button", { name: "Confirmar local" }));
    expect(screen.getByLabelText("Latitude")).toHaveValue(-22.9056);
    expect(screen.getByLabelText("Longitude")).toHaveValue(-47.0608);
  });

  it("começa pelo nome e tipo sem pedir foto ou telefone", () => {
    renderPage(); openCreate();
    expect(screen.getByLabelText("Nome")).toHaveFocus();
    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
    expect(screen.queryByLabelText("Telefone")).not.toBeInTheDocument();
    expect(screen.queryByRole("searchbox", { name: "Buscar localização" })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Capela" })).toBeChecked();
  });
  it("preserva nome, tipo e localização ao voltar entre etapas", () => {
    renderPage(); openCreate();
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Capela São Lucas" } });
    fireEvent.click(screen.getByRole("radio", { name: "Comunidade" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByRole("searchbox", { name: "Buscar localização" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Cadastrar comunidade" })).toBeDisabled();
    fillCoordinates();
    fireEvent.change(screen.getByLabelText("Endereço exibido no site"), { target: { value: "Rua do bairro, 15" } });
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.getByLabelText("Nome")).toHaveValue("Capela São Lucas");
    expect(screen.getByRole("radio", { name: "Comunidade" })).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByLabelText("Latitude")).toHaveValue(-23.56);
    expect(screen.getByLabelText("Endereço exibido no site")).toHaveValue("Rua do bairro, 15");
    expect(screen.getByRole("button", { name: "Cadastrar comunidade" })).toBeEnabled();
  });

  it("retorna aos primeiros passos após salvar a Matriz sem alertar sobre alterações não salvas", async () => {
    server.use(http.get(`${baseUrl}/api/v1/tenants/:tenantSlug/churches`, () => HttpResponse.json([])));
    server.use(http.post(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/churches`, async ({ request }) =>
      HttpResponse.json({ ...await request.json() as UpsertChurchRequest, id: "matriz", tenantId: "sao-jose" })));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const router = createMemoryRouter([
      { path: "/:tenantSlug/admin/paroquia/igrejas", element: <AdminChurchesPage /> },
      { path: "/:tenantSlug/admin", element: <h1>Primeiros passos</h1> },
    ], { initialEntries: ["/sao-jose/admin/paroquia/igrejas?action=new&inicio=matriz"] });
    render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
    fireEvent.change(await screen.findByLabelText("Nome"), { target: { value: "Igreja Matriz" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fillCoordinates();
    fireEvent.change(screen.getByLabelText("Endereço exibido no site"), { target: { value: "Rua da Matriz, 10" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar matriz" }));
    expect(await screen.findByRole("heading", { name: "Primeiros passos" })).toBeVisible();
    expect(screen.queryByRole("alertdialog", { name: "Descartar alterações?" })).not.toBeInTheDocument();
  });
  it("envia os dados e preserva o rascunho após falha", async () => {
    let attempts = 0; let submitted: UpsertChurchRequest | undefined;
    server.use(http.post(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/churches`, async ({ request }) => {
      submitted = await request.json() as UpsertChurchRequest;
      if (++attempts === 1) return HttpResponse.json({ message: "Falha" }, { status: 500 });
      return HttpResponse.json({ ...submitted, id: "saved", tenantId: "sao-jose" });
    }));
    renderPage(); openLocation(); fillCoordinates();
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar capela" }));
    expect(await screen.findByText(/Não foi possível salvar/)).toBeInTheDocument();
    expect(submitted).toMatchObject({ nome: "Capela do bairro", tipo: "capela", latitude: -23.56, longitude: -46.64, urlImg: "", telefone: null });
    expect(screen.getByLabelText("Latitude")).toHaveValue(-23.56);
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar capela" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Nova capela" })).not.toBeInTheDocument());
    expect(attempts).toBe(2);
  });
  it("restaura o foco ao cancelar e mantém a edição direta", async () => {
    renderPage(); const action = screen.getByRole("button", { name: "Cadastrar nova igreja" });
    action.focus(); fireEvent.click(action); fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(); expect(action).toHaveFocus();
    fireEvent.click(await screen.findByRole("button", { name: "Selecionar marcador" }));
    expect(screen.queryByRole("dialog", { name: "Editar igreja" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Editar igreja" }));
    expect(screen.getByRole("dialog", { name: "Editar igreja" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
  });
  it("permite o primeiro cadastro e bloqueia coordenadas inválidas", async () => {
    server.use(http.get(`${baseUrl}/api/v1/tenants/:tenantSlug/churches`, () => HttpResponse.json([])));
    renderPage(); expect(await screen.findByText("Nenhum local cadastrado")).toBeInTheDocument();
    openLocation(); fillCoordinates();
    fireEvent.change(screen.getByLabelText("Latitude"), { target: { value: "99" } });
    expect(screen.getByRole("button", { name: "Cadastrar capela" })).toBeDisabled();
  });
  it("avisa sobre nome repetido antes de avançar", async () => {
    renderPage(); openCreate();
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Igreja Matriz São José" } });
    expect(await screen.findByRole("button", { name: /Ver cadastro existente de Igreja Matriz São José/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuar" })).toBeEnabled();
  });
  it("limpa o cadastro quando muda a paróquia", () => {
    renderPage(); openLocation();
    fireEvent.click(screen.getByRole("link", { name: "Trocar paróquia" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(); openCreate();
    expect(screen.getByLabelText("Nome")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Continuar" })).toBeDisabled();
  });
});
function openCreate() { fireEvent.click(screen.getByRole("button", { name: "Cadastrar nova igreja" })); }
function openLocation() { openCreate(); fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Capela do bairro" } }); fireEvent.click(screen.getByRole("button", { name: "Continuar" })); }
function fillCoordinates() {
  fireEvent.click(screen.getByText("Informar coordenadas manualmente"));
  fireEvent.change(screen.getByLabelText("Latitude"), { target: { value: "-23.56" } });
  fireEvent.change(screen.getByLabelText("Longitude"), { target: { value: "-46.64" } });
}

it("exibe o rótulo do FAB e permite navegar e editar pelo card", async () => {
  renderPage();
  expect(screen.getByRole("button", { name: "Cadastrar nova igreja" })).toHaveAttribute("data-mobile-label", "true");
  expect(screen.getByRole("button", { name: "Cadastrar nova igreja" })).toHaveTextContent("Nova Igreja");
  const next = await screen.findByRole("button", { name: "Próxima igreja" });
  fireEvent.click(next);
  expect(screen.getByRole("button", { name: "Igreja anterior" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Editar igreja" }));
  expect(screen.getByRole("dialog", { name: "Editar igreja" })).toBeInTheDocument();
});

it("abre o card da Matriz ao entrar no administrativo", async () => {
  renderPage();
  const carousel = await screen.findByRole("region", { name: "Igrejas cadastradas" });
  expect(within(carousel).getByRole("heading", { name: "Igreja Matriz São José" })).toBeInTheDocument();
});
