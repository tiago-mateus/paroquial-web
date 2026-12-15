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
  expect(screen.queryByText("Compartilhar intenção")).toBeNull();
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
  fireEvent.click(await screen.findByText("Compartilhar intenção"));
  const field = screen.getByLabelText(/Sua intenção/);
  fireEvent.change(field, { target: { value: "Pela paz" } });
  const publish = screen.getByText("Publicar intenção");
  expect(publish).toBeDisabled();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(publish);
  expect(await screen.findByRole("alert")).toHaveTextContent("Tente mais tarde.");
  expect(field).toHaveValue("Pela paz");
  expect(body).toEqual({ content: "Pela paz", consent: true });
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
  fireEvent.click(await screen.findByRole("button", { name: "Rezei por esta intenção" }));
  expect(await screen.findByText("1 oração")).toBeInTheDocument();
  release();
  expect(await screen.findByText("Seja o primeiro a rezar")).toBeInTheDocument();
  server.use(
    http.post(feed + "/1/pray", () => {
      prayed = true;
      return HttpResponse.json({ ok: true });
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Rezei por esta intenção" }));
  await waitFor(() => expect(prayed).toBe(true));
  expect(await screen.findByText("Já rezei")).toBeDisabled();
  expect(keys.size).toBe(1);
  expect([...keys][0]).toMatch(/^[0-9a-f-]{36}$/);
});
