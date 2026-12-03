import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { handlers } from "../../mocks/handlers";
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
    expect(screen.getByRole("region", { name: /\d{2} de/ })).toBeInTheDocument();

    const events = await screen.findAllByRole("button", { name: /Santa Missa|Terço dos Homens/i });
    fireEvent.click(events[0]);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fechar detalhes" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("permite navegar para o próximo mês", async () => {
    renderCalendar("2026-12-02");
    fireEvent.click(screen.getByRole("button", { name: "Mês" }));
    expect(screen.getByText("Dezembro de 2026")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /janeiro de 2027, mês adjacente/ }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(screen.getByText("Janeiro de 2027")).toBeInTheDocument();
  });

  it("oferece a semana compacta e permite expandir o mês no mobile", async () => {
    renderCalendar();

    expect(screen.getByRole("grid", { name: "Calendário semanal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Semana anterior" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima semana" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: "Mês" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("grid", { name: "Calendário mensal" })).toBeInTheDocument();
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

    fireEvent.click(await screen.findByRole("button", { name: /Próxima data com eventos.*01 de janeiro/ }));
    expect(screen.getByRole("heading", { name: /01 de janeiro/ })).toHaveFocus();
    expect(within(await screen.findByRole("button", { name: /Missa de ano novo/ })).getByText("23:00")).toBeInTheDocument();
  });
});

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
