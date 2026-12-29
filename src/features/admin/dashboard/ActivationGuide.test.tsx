import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { FreePlanPanel } from "./FreePlanPanel";
import { assistanceUrl, readDismissed, setupTasks } from "./activation";
import type { CommercialStatus } from "./useCommercialStatus";
import { apiFetch } from "../../../shared/api/http";

vi.mock("../../../shared/api/http", () => ({ apiFetch: vi.fn() }));

const draft: CommercialStatus = {
  plan: "premium", emailVerified: true, published: false,
  setup: { hasMatriz: false, hasEvent: false, hasChannel: false },
  usage: { churches: 0, events: 0, channels: 0, highlights: 0 },
  limits: { churches: 15, events: null, channels: null, highlights: 10 },
};
function Panel({ initial }: { initial: CommercialStatus }) {
  const [minimized, setMinimized] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const query = useQuery({ queryKey: ["commercial", "teste"], initialData: initial, enabled: false });
  return <FreePlanPanel slug="teste" name="Paróquia Exemplo" data={query.data} minimized={minimized}
    onMinimize={setMinimized} celebrate={celebrate} onCelebrate={setCelebrate}/>;
}
function show(data = draft) {
  return render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter><Panel initial={data}/></MemoryRouter>
  </QueryClientProvider>);
}
beforeEach(() => {
  localStorage.clear();
  vi.mocked(apiFetch).mockReset();
});

it("distingue capelas, canais ocultos e atividade fora do mês da cota", () => {
  const tasks = setupTasks("teste", { ...draft, usage: { ...draft.usage, churches: 1, channels: 1 },
    setup: { hasMatriz: false, hasEvent: true, hasChannel: false } }, {});
  expect(tasks.map(item => item.done)).toEqual([false, true, false]);
});

it("permite pular e retomar sem marcar etapas incompletas ou afetar outra paróquia", () => {
  show();
  expect(screen.getByRole("link", { name: "Cadastrar a Matriz" })).toHaveAttribute("href", "/teste/admin/paroquia/igrejas?action=new&inicio=matriz");
  fireEvent.click(screen.getByText("Pular por enquanto"));
  expect(screen.getByRole("link", { name: "Adicionar a primeira missa" })).toHaveAttribute("href", "/teste/admin/calendario?action=new&inicio=agenda");
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
  fireEvent.click(screen.getByRole("button", { name: "Continuar depois" }));
  expect(readDismissed("teste")).toBe(true);
  expect(readDismissed("outra")).toBe(false);
  fireEvent.click(screen.getByText("Retomar primeiros passos"));
  expect(readDismissed("teste")).toBe(false);
});

it("exibe apenas benefícios ainda não explorados do Essencial", () => {
  show({ ...draft, usage: { ...draft.usage, churches: 1, highlights: 2 }, setup: { hasMatriz: true, hasEvent: false, hasChannel: false } });
  expect(screen.getByText("Adicionar capela")).toBeVisible();
  expect(screen.queryByText("Criar destaque")).toBeNull();
  expect(screen.queryByText("Solicitar implantação assistida")).toBeNull();
});

it("permite dispensar implantação assistida e não envia mensagens", () => {
  expect(assistanceUrl("Exemplo", "https://example.invalid")).toBeUndefined();
  const url = assistanceUrl("São José", "https://wa.me/5500000000000");
  expect(new URL(url!).searchParams.get("text")).toContain("São José");
  show({ ...draft, plan: "pro" });
  fireEvent.click(screen.getByText("Prefiro configurar por conta própria"));
  expect(screen.queryByText("Solicitar implantação assistida")).toBeNull();
  expect(apiFetch).not.toHaveBeenCalled();
});

it("só compartilha após a resposta da publicação e encerra o guia", async () => {
  vi.mocked(apiFetch).mockResolvedValue(undefined);
  show();
  expect(screen.queryByText("Copiar link")).toBeNull();
  fireEvent.click(screen.getByText("Publicar página"));
  expect(await screen.findByText("Sua paróquia está no ar!")).toBeVisible();
  expect(apiFetch).toHaveBeenCalledWith(
    "/api/v1/admin/tenants/teste/commercial/publish",
    expect.objectContaining({ method: "POST", headers: expect.objectContaining({ "X-Product-Visitor": expect.any(String) }) }),
  );
  expect(screen.getByText("Copiar link")).toBeVisible();
  fireEvent.click(screen.getByText("Voltar ao painel"));
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.queryByText("Sua paróquia está no ar!")).toBeNull();
});

it("não anuncia sucesso quando a API recusa a publicação", async () => {
  vi.mocked(apiFetch).mockRejectedValue({ code: "PUBLICATION_UNAVAILABLE" });
  show();
  fireEvent.click(screen.getByText("Publicar página"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível publicar");
  expect(screen.queryByText("Copiar link")).toBeNull();
});

it("protege a página suspensa", () => {
  show({ ...draft, suspended: true });
  expect(screen.queryByText("Publicar página")).toBeNull();
  expect(screen.queryByText("Copiar link")).toBeNull();
});
