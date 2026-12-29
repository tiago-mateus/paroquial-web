import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PublicLayout } from "../../app/routes";
import { handlers } from "../../mocks/handlers";
import { PublicHomePage } from "./PublicHomePage";

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
afterEach(() => { server.resetHandlers(); vi.useRealTimers(); });

describe("PublicHomePage", () => {
  it("apresenta a paróquia, agenda, destaques e navegação pública", async () => {
    vi.setSystemTime(new Date("2026-12-03T20:30:00Z"));
    server.use(http.get("*/api/v1/tenants/sao-jose/events", () => HttpResponse.json([{
      id: "missa", sourceId: "missa", occurrenceId: "missa", tenantSlug: "sao-jose",
      title: "Santa Missa", start: "2026-12-03T18:00:00", type: "missa", repeat: "none", repeatWeekdays: [],
    }])));
    renderHome("/sao-jose");

    expect(await screen.findByRole("heading", { name: "Paróquia Santo Antônio de Pádua", level: 1 })).toBeInTheDocument();
    expect(await screen.findByText("Agenda de hoje")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Evangelho do dia/ })).toBeInTheDocument();
    expect(await screen.findAllByText("Santa Missa")).not.toHaveLength(0);
    const navigation = screen.getByRole("navigation", { name: "Navegação principal da paróquia" });
    expect(within(navigation).getAllByRole("link")).toHaveLength(4);
    expect(screen.queryByRole("link", { name: /^Intenções de oração/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Secretaria/i })).toHaveAttribute("href", "https://wa.me/5511999999999");
    expect(screen.queryByRole("link", { name: "Ver canais oficiais" })).not.toBeInTheDocument();
    const highlights = screen.getByRole("region", { name: "Destaques" });
    const agenda = screen.getByRole("region", { name: "Agenda de hoje" });
    expect(highlights.compareDocumentPosition(agenda) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole("link", { name: /eventos? hoje/ })).not.toBeInTheDocument();
  });

  it("mostra a Liturgia, o card de oração e os comunicados nessa ordem", async () => {
    server.use(
      http.get("*/api/v1/tenants/sao-jose", () => HttpResponse.json({
        slug: "sao-jose", id: "1", name: "São José", communityEnabled: true,
      })),
      http.get("*/api/v1/tenants/sao-jose/banners", () => HttpResponse.json([
        { id: "1", titulo: "Comunicado paroquial", tipo: "text", descricao: "Aviso da semana" },
      ])),
    );
    renderHome("/sao-jose");
    const navigation = within(screen.getByRole("navigation", { name: "Navegação principal da paróquia" }));
    const mural = await screen.findByRole("link", { name: /^Intenções de oração/ });
    const liturgy = screen.getByRole("link", { name: /Evangelho do dia/ }).closest("article");
    expect(mural).toHaveAttribute("href", "/sao-jose/comunidade");
    expect(liturgy).not.toContainElement(mural);
    expect(liturgy?.nextElementSibling).toBe(mural);
    const announcements = await screen.findByRole("region", { name: "Comunicados da comunidade" });
    expect(mural.compareDocumentPosition(announcements) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(mural).toHaveTextContent("Deixe seu pedido ou reze com a comunidade");
    expect(screen.getByRole("link", { name: /Evangelho do dia/ })).toHaveAttribute("href", "https://liturgiadiaria.edicoescnbb.com.br");
    expect(navigation.getAllByRole("link").map(link => link.textContent)).toEqual(["Início", "Agenda", "Igrejas", "Links"]);
  });

  it("abre os horários de confissão a partir do hero", async () => {
    renderHome("/sao-jose");

    fireEvent.click(await screen.findByRole("button", { name: /Confissões/i }));

    expect(screen.getByRole("dialog", { name: "Horários de confissões" })).toBeInTheDocument();
    expect(screen.getByText("Quarta a Sexta")).toBeInTheDocument();
  });

  it("usa o mesmo destaque para eventos simultâneos e mantém os links para a Agenda", async () => {
    vi.setSystemTime(new Date("2026-12-03T20:30:00Z"));
    server.use(http.get("*/api/v1/tenants/sao-jose/events", () => HttpResponse.json(
      ["Missa na matriz", "Missa na capela"].map((title, index) => ({
        id: String(index), sourceId: String(index), occurrenceId: String(index), tenantSlug: "sao-jose",
        title, location: "Igreja", start: "2026-12-03T18:00:00", type: "missa", repeat: "none", repeatWeekdays: [],
      })),
    )));
    renderHome("/sao-jose");
    const events = await screen.findByRole("list", { name: "Eventos de hoje" });
    const cards = within(events).getAllByRole("button", { name: /A seguir.*18:00/ });
    expect(cards).toHaveLength(2);
    cards[0].focus();
    fireEvent.click(cards[0]);
    const details = within(screen.getByRole("dialog", { name: "Missa na matriz" }));
    expect(details.getByText(/18h00/)).toBeInTheDocument();
    expect(details.getByRole("link", { name: /Como chegar a Igreja/ })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cards[0]).toHaveFocus();
    expect(screen.getByRole("link", { name: "Ver agenda" })).toHaveAttribute("href", "/sao-jose/agenda");
  });

  it("abre também os detalhes do próximo evento quando hoje não tem programação", async () => {
    vi.setSystemTime(new Date("2026-12-03T16:00:00Z"));
    server.use(http.get("*/api/v1/tenants/sao-jose/events", () => HttpResponse.json([{
      id: "next", sourceId: "next", occurrenceId: "next", tenantSlug: "sao-jose",
      title: "Encontro da comunidade", start: "2026-12-04T19:00:00",
      type: "encontro", repeat: "none", repeatWeekdays: [],
    }])));
    renderHome("/sao-jose");

    fireEvent.click(await screen.findByRole("button", { name: /Encontro da comunidade.*19:00/ }));
    expect(screen.getByRole("dialog", { name: "Encontro da comunidade" })).toHaveTextContent("Sexta-feira, 4 de dezembro");
    expect(screen.getByRole("link", { name: "Ver agenda" })).toHaveAttribute("href", "/sao-jose/agenda");
  });

  it("mantém os textos das ações fixos mesmo com valores legados", async () => {
    renderHome("/nossa-senhora");

    expect(await screen.findByRole("link", { name: /Secretaria/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confissões/i })).toBeInTheDocument();
    expect(screen.getByText("Falar no WhatsApp")).toBeInTheDocument();
    expect(screen.getByText("Ver horários")).toBeInTheDocument();
    expect(screen.queryByText("Enviar mensagem")).not.toBeInTheDocument();
    expect(screen.queryByText("Atendimento semanal")).not.toBeInTheDocument();
  });

  it("informa quando não há horários de confissão publicados", async () => {
    renderHome("/erro-links");
    fireEvent.click(await screen.findByRole("button", { name: /Confissões/i }));
    expect(screen.getByText("Nenhum horário publicado")).toBeInTheDocument();
  });

  it("ignora visitas na prévia mesmo quando a navegação remove a consulta", async () => {
    const views = vi.fn();
    server.use(http.post("*/api/v1/tenants/sao-jose/analytics/views", () => {
      views();
      return new HttpResponse(null, { status: 204 });
    }));
    const frame = document.createElement("iframe");
    frame.dataset.parishPreview = "";
    const frameElement = vi.spyOn(window, "frameElement", "get").mockReturnValue(frame);
    try {
      const preview = renderHome("/sao-jose");
      await screen.findByRole("heading", { level: 1 });
      preview.unmount();
      expect(views).not.toHaveBeenCalled();
    } finally {
      frameElement.mockRestore();
    }
    renderHome("/sao-jose");
    await waitFor(() => expect(views).toHaveBeenCalledTimes(1));
  });

  it("mostra um estado claro quando a paróquia não existe", async () => {
    renderHome("/paroquia-inexistente");

    expect(await screen.findByText("Paróquia não encontrada")).toBeInTheDocument();
  });
});

function renderHome(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/:tenantSlug" element={<PublicHomePage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
