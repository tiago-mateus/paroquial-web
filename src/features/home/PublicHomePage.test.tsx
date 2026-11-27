import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PublicLayout } from "../../app/routes";
import { handlers } from "../../mocks/handlers";
import { PublicHomePage } from "./PublicHomePage";

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

describe("PublicHomePage", () => {
  it("apresenta a paróquia, agenda, destaques e navegação pública", async () => {
    renderHome("/inicio/sao-jose");

    expect(await screen.findByRole("heading", { name: "Paróquia Santo Antônio de Pádua", level: 1 })).toBeInTheDocument();
    expect(await screen.findByText("Agenda de hoje")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Acompanhar liturgia/ })).toBeInTheDocument();
    expect(await screen.findAllByText("Santa Missa")).not.toHaveLength(0);
    expect(screen.getByRole("navigation", { name: "Navegação principal da paróquia" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Secretaria/i })).toHaveAttribute("href", "https://wa.me/5511999999999");
    expect(screen.queryByRole("link", { name: "Ver canais oficiais" })).not.toBeInTheDocument();
    const highlights = screen.getByRole("region", { name: "Destaques" });
    const agenda = screen.getByRole("region", { name: "Agenda de hoje" });
    expect(highlights.compareDocumentPosition(agenda) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("link", { name: /eventos? hoje/ })).toHaveAttribute("href", "#today-agenda-title");
  });

  it("abre os horários de confissão a partir do hero", async () => {
    renderHome("/inicio/sao-jose");

    fireEvent.click(await screen.findByRole("button", { name: /Confissões/i }));

    expect(screen.getByRole("dialog", { name: "Horários de confissões" })).toBeInTheDocument();
    expect(screen.getByText("Quarta a Sexta")).toBeInTheDocument();
  });

  it("mantém os textos das ações fixos mesmo com valores legados", async () => {
    renderHome("/inicio/nossa-senhora");

    expect(await screen.findByRole("link", { name: /Secretaria/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confissões/i })).toBeInTheDocument();
    expect(screen.getByText("Falar no WhatsApp")).toBeInTheDocument();
    expect(screen.getByText("Ver horários")).toBeInTheDocument();
    expect(screen.queryByText("Enviar mensagem")).not.toBeInTheDocument();
    expect(screen.queryByText("Atendimento semanal")).not.toBeInTheDocument();
  });

  it("informa quando não há horários de confissão publicados", async () => {
    renderHome("/inicio/erro-links");
    fireEvent.click(await screen.findByRole("button", { name: /Confissões/i }));
    expect(screen.getByText("Nenhum horário publicado")).toBeInTheDocument();
  });

  it("mostra um estado claro quando a paróquia não existe", async () => {
    renderHome("/inicio/paroquia-inexistente");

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
            <Route path="/inicio/:tenantSlug" element={<PublicHomePage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
