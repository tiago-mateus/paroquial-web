import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import CommunityPage from "./CommunityPage";

const root = "*/api/v1/tenants/teste";
const feed = root + "/community/intentions";
const server = setupServer(
  http.get(root, () => HttpResponse.json({ id: "a", slug: "teste", communityEnabled: true })),
);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/comunidade/teste"]}>
        <Routes>
          <Route path="/comunidade/:tenantSlug" element={<CommunityPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("não oferece publicação quando o mural está desativado", async () => {
  server.use(http.get(root, () => HttpResponse.json({ slug: "teste" })));
  show();
  expect(await screen.findByText("Mural indisponível")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Pedir oração" })).toBeNull();
});

it("exige ciência da publicação, mantém o texto após erro e envia sem nome", async () => {
  let body: unknown;
  server.use(
    http.get(feed, () => HttpResponse.json({ items: [], next: null })),
    http.post(feed, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ code: "RATE_LIMITED", message: "Tente mais tarde." }, { status: 429 });
    }),
  );
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Pedir oração" }));
  const field = screen.getByLabelText(/Sua intenção/);
  fireEvent.change(field, { target: { value: "Pela paz" } });
  const publish = screen.getByText("Publicar intenção");
  expect(publish).toBeDisabled();
  fireEvent.click(screen.getByRole("checkbox", { name: /ficarão públicos por até 30 dias/ }));
  fireEvent.click(publish);
  expect(await screen.findByRole("alert")).toHaveTextContent("Tente mais tarde.");
  expect(field).toHaveValue("Pela paz");
  expect(body).toEqual({ content: "Pela paz", consent: true, forMass: false, isPublic: true, massDate: null, massTime: null });
});

it("reverte a oração quando a API recusa e mantém a chave na nova tentativa", async () => {
  let prayed = false;
  const keys = new Set<string | null>();
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(feed, ({ request }) => {
      keys.add(request.headers.get("X-Community-Key"));
      return HttpResponse.json({
        items: [
          { id: "1", name: null, content: "Pela paz", createdAt: new Date(), prayers: Number(prayed), prayed },
        ],
        next: null,
      });
    }),
    http.post(feed + "/1/pray", async ({ request }) => {
      keys.add(request.headers.get("X-Community-Key"));
      await pending;
      return HttpResponse.error();
    }),
  );
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Rezar" }));
  expect(await screen.findByText("1 pessoa rezou")).toBeInTheDocument();
  release();
  expect(await screen.findByText("Seja o primeiro a rezar")).toBeInTheDocument();
  server.use(
    http.post(feed + "/1/pray", () => {
      prayed = true;
      return HttpResponse.json({ ok: true });
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Rezar" }));
  await waitFor(() => expect(prayed).toBe(true));
  expect(await screen.findByText("Já rezei")).toBeDisabled();
  expect(keys.size).toBe(1);
  expect([...keys][0]).toMatch(/^[0-9a-f-]{36}$/);
});


it("usa o seletor compacto sem alterar o filtro do servidor", async () => {
  const filters: Array<string | null> = [];
  server.use(
    http.get(feed, ({ request }) => {
      filters.push(new URL(request.url).searchParams.get("filter"));
      return HttpResponse.json({ items: [], next: null });
    }),
  );
  show();
  expect(await screen.findByRole("heading", { name: "Intenções de oração", level: 1 })).toBeInTheDocument();
  expect(screen.getByText("Tg 5,16")).toBeInTheDocument();
  expect(await screen.findByText("Ainda não há intenções")).toBeInTheDocument();
  const select = screen.getByRole("combobox", { name: "Filtrar intenções" });
  expect(select).toHaveValue("recent");
  fireEvent.change(select, { target: { value: "unanswered" } });
  expect(await screen.findByText("Nenhuma intenção aguardando oração")).toBeInTheDocument();
  expect(filters).toEqual(["recent", "unanswered"]);
});

it("move as opções para o cabeçalho, preservando exclusão, denúncia e foco", async () => {
  server.use(http.get(feed, () => HttpResponse.json({
    items: [{ id: "1", name: "Maria", content: "Pelas famílias", createdAt: new Date(), prayers: 8, mine: true }],
    next: null,
  })));
  show();
  expect(await screen.findByText("8 pessoas rezaram")).toBeInTheDocument();
  const options = screen.getByRole("button", { name: "Mais opções da intenção" });
  expect(options.closest("header")).toContainElement(screen.getByText("Maria"));
  fireEvent.click(options);
  expect(options).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("button", { name: "Denunciar" })).toBeInTheDocument();
  fireEvent.keyDown(options, { key: "Escape" });
  expect(options).toHaveFocus();
  expect(options).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(options);
  fireEvent.click(screen.getByRole("button", { name: "Excluir intenção" }));
  expect(screen.getByRole("dialog", { name: "Excluir intenção?" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(options).toHaveFocus();
});
