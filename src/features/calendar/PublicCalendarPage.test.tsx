import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers } from "../../mocks/handlers";
import type { CalendarEvent } from "../../shared/api/events";
import { toDateKey } from "./calendar.utils";
import { PublicCalendarPage } from "./PublicCalendarPage";

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => sessionStorage.removeItem("paroquial-public-calendar-view"));
afterEach(() => { server.resetHandlers(); vi.useRealTimers(); });

describe("PublicCalendarPage", () => {
  it("preserva a origem da demonstração ao preencher e trocar a data", () => {
    renderCalendar("", "&origem=demonstracao");
    const location = screen.getByRole("status", { name: "Endereço atual" });
    const before = location.textContent;
    expect(before).toMatch(/date=\d{4}-\d{2}-\d{2}&origem=demonstracao/);
    fireEvent.click(screen.getByRole("button", { name: "Próxima semana" }));
    const dates = within(screen.getByRole("grid", { name: "Calendário semanal" })).getAllByRole("button");
    fireEvent.click(dates[0]);
    expect(location).toHaveTextContent(/date=\d{4}-\d{2}-\d{2}&origem=demonstracao/);
    expect(location.textContent).not.toBe(before);
  });

  it("mostra a agenda do dia e abre os detalhes de um evento", async () => {
    renderCalendar();

    expect(await screen.findByRole("heading", { name: "Agenda", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /\d{1,2} de/ })).toBeInTheDocument();

    const events = await screen.findAllByRole("button", { name: /Santa Missa|Terço dos Homens/i });
    fireEvent.click(events[0]);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fechar detalhes" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("reúne data e hora no detalhe e destaca a rota sem repetir a categoria", async () => {
    serveEvents([occurrence("Missa", "18:00", {
      end: "2026-12-03T19:15:00",
      location: "Capela da comunidade",
      description: "Leitura e oração.",
      repeat: "weekly",
    })]);
    renderCalendar("2026-12-03");

    const card = await screen.findByRole("button", { name: /Missa.*Capela da comunidade/ });
    expect(within(card).getByText("até 19:15")).toHaveAttribute("datetime", "2026-12-03T19:15:00");
    card.focus();
    fireEvent.click(card);
    const dialog = within(screen.getByRole("dialog", { name: "Missa" }));
    expect(dialog.getAllByText("Missa", { exact: true })).toHaveLength(1);
    expect(dialog.getByText(/Quinta-feira, 3 de dezembro/)).toHaveAttribute("datetime", "2026-12-03");
    expect(dialog.getByText(/18h00 às 19h15/)).toBeInTheDocument();
    expect(dialog.getByRole("link", { name: /Como chegar a Capela da comunidade/ })).toHaveAttribute("target", "_blank");
    expect(dialog.getByText("Evento semanal")).toBeInTheDocument();
    expect(dialog.getByText("Leitura e oração.")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(card).toHaveFocus();
  });

  it("não mostra rota ou seção de descrição quando esses dados estão ausentes", async () => {
    serveEvents([occurrence("Encontro paroquial", "18:00", { description: " ", location: " ", type: "outro" })]);
    renderCalendar("2026-12-03");

    fireEvent.click(await screen.findByRole("button", { name: /Encontro paroquial/ }));
    const dialog = within(screen.getByRole("dialog", { name: "Encontro paroquial" }));
    expect(dialog.getByText("Local a confirmar")).toBeInTheDocument();
    expect(dialog.queryByRole("link", { name: /Como chegar/ })).not.toBeInTheDocument();
    expect(dialog.queryByRole("heading", { name: "Sobre o evento" })).not.toBeInTheDocument();
    expect(dialog.queryByText("Outro evento")).not.toBeInTheDocument();
  });

  it("permite navegar para o próximo mês", async () => {
    renderCalendar("2026-12-02");
    fireEvent.click(screen.getByRole("button", { name: "Mês" }));
    expect(screen.getByRole("heading", { name: "Dezembro de 2026" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /janeiro de 2027, mês adjacente/ }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(screen.getByRole("heading", { name: "Janeiro de 2027" })).toBeInTheDocument();
  });

  it("oferece a semana compacta e expande o mês, ambos de domingo a sábado", () => {
    renderCalendar("2026-12-08");

    const week = screen.getByRole("grid", { name: "Calendário semanal" });
    const weekDays = within(week).getAllByRole("button");
    expect(weekDays[0]).toHaveAccessibleName(/^domingo, 6 de dezembro/);
    expect(weekDays[6]).toHaveAccessibleName(/^sábado, 12 de dezembro/);
    expect(screen.getByRole("button", { name: "Semana anterior" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima semana" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Mês" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    const month = screen.getByRole("grid", { name: "Calendário mensal" });
    const firstRow = within(month).getAllByRole("row")[0];
    const monthDays = within(firstRow).getAllByRole("button");
    expect(monthDays[0]).toHaveAccessibleName(/^domingo, 29 de novembro.*mês adjacente/);
    expect(monthDays[6]).toHaveAccessibleName(/^sábado, 5 de dezembro/);
  });

  it("mostra um ponto por dia com eventos e mantém a contagem acessível", async () => {
    serveEvents([
      occurrence("Missa de terça", "18:00", { start: "2026-12-01T18:00:00" }),
      occurrence("Missa de quarta", "18:00", { start: "2026-12-02T18:00:00" }),
      occurrence("Novena de quarta", "19:00", { start: "2026-12-02T19:00:00" }),
      occurrence("Missa de quinta", "18:00"),
      occurrence("Novena de quinta", "19:00"),
      occurrence("Adoração de quinta", "20:00"),
      ...Array.from({ length: 6 }, (_, index) => occurrence(`Celebração de sexta ${index + 1}`, "18:00", { start: "2026-12-04T18:00:00" })),
    ]);
    renderCalendar("2026-12-03");
    const week = within(screen.getByRole("grid", { name: "Calendário semanal" }));
    await week.findByRole("button", { name: /1 de dezembro de 2026.*1 evento$/ });
    for (const [day, total] of [[30, 0], [1, 1], [2, 2], [3, 3], [4, 6]]) {
      const date = day === 30 ? "30 de novembro de 2026" : `${day} de dezembro de 2026`;
      const button = week.getByRole("button", { name: new RegExp(`${date},.*${total ? `${total} eventos?` : "sem eventos"}$`) });
      expect(button.querySelectorAll(".rounded-full")).toHaveLength(Number(total > 0));
      expect(button).not.toHaveTextContent("+");
    }
  });

  it("dá o mesmo destaque ao próximo horário e identifica eventos em andamento e encerrados", async () => {
    vi.setSystemTime(new Date("2026-12-03T20:30:00Z"));
    serveEvents([
      occurrence("Celebração", "17:00", { end: "2026-12-03T18:00:00" }),
      occurrence("Missa na matriz", "18:00"),
      occurrence("Missa na capela", "21:00", { start: "2026-12-03T21:00:00Z" }),
      occurrence("Adoração", "19:00"),
      occurrence("Oração da tarde", "16:00"),
    ]);
    renderCalendar("2026-12-03");
    expect(await screen.findByRole("button", { name: /Celebração.*Em andamento/ })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Missa.*A seguir/ })).toHaveLength(2);
    expect(screen.getByRole("button", { name: /Oração da tarde.*Encerrado/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Adoração/ })).not.toHaveTextContent(/A seguir/);
  });

  it("apresenta eventos de dia inteiro sem status de andamento e preserva horários reais à meia-noite", async () => {
    vi.setSystemTime(new Date("2026-12-03T20:30:00Z"));
    serveEvents([
      occurrence("Festa", "00:00", { end: "2026-12-04T00:00:00" }),
      occurrence("Vigília", "00:00", { end: "2026-12-03T01:00:00" }),
      occurrence("Missa", "18:00", { end: "2026-12-03T18:00:00" }),
    ]);
    renderCalendar("2026-12-03");
    const festa = await screen.findByRole("button", { name: /Festa.*Dia inteiro/ });
    expect(festa).not.toHaveTextContent("Em andamento");
    expect(screen.getByRole("button", { name: /Vigília.*00:00.*Encerrado/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Missa.*A seguir/ })).toBeInTheDocument();
    fireEvent.click(festa);
    expect(within(screen.getByRole("dialog")).getByText("Dia inteiro")).toBeInTheDocument();
  });

  it("mostra a hora de término quando válida e mantém títulos e locais completos", async () => {
    const title = "Celebração de encerramento da Festa de Nossa Senhora do Perpétuo Socorro";
    const place = "Comunidade Nossa Senhora do Perpétuo Socorro e São Francisco das Chagas";
    serveEvents([
      occurrence(title, "08:00", { end: "2026-12-03T09:15:00", location: place }),
      occurrence("Encontro aberto", "08:00", { end: "2026-12-03T07:00:00", location: " ", type: "encontro" }),
    ]);
    renderCalendar("2026-12-03");
    const card = await screen.findByRole("button", { name: /Celebração de encerramento/ });
    expect(within(card).getByText(title)).toBeInTheDocument();
    expect(within(card).getByText(place)).toBeInTheDocument();
    expect(within(card).getByText("08:00")).toHaveAttribute("datetime", "2026-12-03T08:00:00");
    expect(within(card).getByText("até 09:15")).toHaveAttribute("datetime", "2026-12-03T09:15:00");
    const simultaneous = within(screen.getByRole("button", { name: /Encontro aberto/ }));
    expect(simultaneous.getByText("08:00")).toBeInTheDocument();
    expect(simultaneous.getByText("Local a confirmar")).toBeInTheDocument();
    expect(simultaneous.queryByText(/até 07:00/)).not.toBeInTheDocument();
    expect(simultaneous.queryByText("Encontro", { exact: true })).not.toBeInTheDocument();
  });

  it("combina tipo e local e restaura o foco ao limpar um resultado vazio", async () => {
    const longLocation = "Comunidade Nossa Senhora do Perpétuo Socorro e São Francisco das Chagas";
    serveEvents([
      occurrence("Santa Missa", "18:00", { location: longLocation }),
      occurrence("Novena", "19:00", { location: "Igreja Matriz", type: "novena" }),
    ]);
    renderCalendar("2026-12-03");
    fireEvent.click(await screen.findByRole("button", { name: "Filtrar" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Tipo de evento" }), { target: { value: "missa" } });
    expect(screen.getByRole("button", { name: /Santa Missa/ })).toHaveTextContent(longLocation);
    expect(screen.queryByRole("button", { name: /Novena/ })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "Local" }), { target: { value: "Igreja Matriz" } });
    expect(screen.getByText("Nenhum evento com estes filtros")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByRole("button", { name: "Filtrar" })).toHaveFocus();
    expect(screen.getByRole("button", { name: /Novena/ })).toBeInTheDocument();
  });

  it("sugere a próxima data sem sair do dia vazio", async () => {
    vi.setSystemTime(new Date("2026-12-02T15:00:00Z"));
    serveEvents([occurrence("Santa Missa", "18:00")]);
    renderCalendar("2026-12-02");
    expect(await screen.findByText("Sem eventos neste dia")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Próxima data com eventos.*3 de dezembro/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /2 de dezembro/ })).toBeInTheDocument();
  });

  it("muda de semana com o teclado na virada do ano e só seleciona ao confirmar", () => {
    renderCalendar("2027-01-02", "&origem=demonstracao");
    const selected = screen.getByRole("button", { name: /2 de janeiro de 2027.*selecionado/ });
    selected.focus();
    fireEvent.keyDown(selected, { key: "ArrowRight" });
    const sunday = screen.getByRole("button", { name: /3 de janeiro de 2027/ });
    expect(sunday).toHaveFocus();
    fireEvent.keyDown(sunday, { key: "End" });
    const saturday = screen.getByRole("button", { name: /9 de janeiro de 2027/ });
    expect(saturday).toHaveFocus();
    fireEvent.keyDown(saturday, { key: "Home" });
    expect(sunday).toHaveFocus();
    expect(screen.getByRole("status", { name: "Endereço atual" })).toHaveTextContent("date=2027-01-02");
    fireEvent.click(sunday);
    expect(screen.getByRole("status", { name: "Endereço atual" })).toHaveTextContent("date=2027-01-03");
  });

  it("oferece recuperação se a programação falhar", async () => {
    server.use(http.get("*/api/v1/tenants/sao-jose/events", () => HttpResponse.json(null, { status: 503 })));
    renderCalendar("2026-12-03");
    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent("Não foi possível carregar a agenda");
    serveEvents([occurrence("Santa Missa", "18:00")]);
    fireEvent.click(within(error).getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByRole("button", { name: /Santa Missa/ })).toBeInTheDocument();
  });

  it("resume o dia encerrado no fuso paroquial e avança para a próxima data no novo ano", async () => {
    vi.setSystemTime(new Date("2027-01-01T02:30:00Z"));
    const occurrence = (id: string, title: string, start: string) => ({ id, sourceId: id, occurrenceId: id, tenantSlug: "sao-jose", title, start, type: "missa", repeat: "none", repeatWeekdays: [] });
    const events = [
      occurrence("last", "Missa de fim de ano", "2026-12-31T20:00:00"),
      occurrence("next", "Missa de ano novo", "2027-01-02T02:00:00Z"),
    ];
    server.use(http.get("*/api/v1/tenants/sao-jose/events", ({ request }) => {
      const { searchParams } = new URL(request.url);
      const dates = ["2026-12-31", "2027-01-01"];
      return HttpResponse.json(events.filter((_, index) => dates[index] >= searchParams.get("start")! && dates[index] <= searchParams.get("end")!));
    }));
    renderCalendar("2026-12-31");
    expect(await screen.findByText("Hoje · Programação encerrada")).toBeInTheDocument();
    expect(within(screen.getByRole("button", { name: /Missa de fim de ano/ })).getByText("20:00")).toBeInTheDocument();
    expect(screen.queryByText("Encerrado", { exact: true })).not.toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: /Próxima data com eventos.*1 de janeiro/ }));
    expect(screen.getByRole("heading", { name: /1 de janeiro/ })).toHaveFocus();
    expect(within(await screen.findByRole("button", { name: /Missa de ano novo/ })).getByText("23:00")).toBeInTheDocument();
  });
});

function occurrence(title: string, time: string, fields: Partial<CalendarEvent> = {}): CalendarEvent {
  return { id: title, sourceId: title, occurrenceId: title, tenantSlug: "sao-jose", title, start: `2026-12-03T${time}:00`, type: "missa", repeat: "none", repeatWeekdays: [], ...fields };
}

function serveEvents(events: CalendarEvent[]) {
  server.use(http.get("*/api/v1/tenants/sao-jose/events", () => HttpResponse.json(events)));
}

function CalendarAddress() {
  return <output aria-label="Endereço atual">{useLocation().search}</output>;
}

function renderCalendar(date = toDateKey(new Date()), query = "") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const path = `/calendario/sao-jose?date=${date}${query}`;

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/calendario/:tenantSlug" element={<><PublicCalendarPage />{query ? <CalendarAddress /> : null}</>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
