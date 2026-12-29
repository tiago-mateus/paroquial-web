import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { apiFetch } from "../../../shared/api/http";
import { FreeOnboardingGuide } from "./FreeOnboardingGuide";
import type { CommercialStatus } from "./useCommercialStatus";
import { massSchedule, savePendingPlan } from "./onboardingDraft";

vi.mock("../../../shared/api/http", () => ({ apiFetch: vi.fn() }));
vi.mock("../../../shared/launchMode", async importOriginal => ({ ...await importOriginal<typeof import("../../../shared/launchMode")>(), freemiumEnabled: true, launchMode: true }));

const data: CommercialStatus = {
  plan: "free", published: false, emailVerified: false,
  setup: { hasMatriz: false, hasEvent: false, hasChannel: false },
  usage: { churches: 0, events: 0, channels: 0, highlights: 0 },
  limits: { churches: 1, events: 30, channels: 3, highlights: 0 },
};
const parish = { name: "Paróquia Teste", slug: "teste", id: "1", cidade: "Fortaleza", estado: "CE" };
const matriz = { id: "1", tenantId: "1", nome: "Igreja Matriz", endereco: "Rua da Matriz", latitude: -3, longitude: -38, urlImg: "", telefone: null, tipo: "matriz" };

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.mocked(apiFetch).mockReset();
  vi.mocked(apiFetch).mockImplementation(async (path) => {
    if (path === "/api/v1/tenants/teste") return parish;
    if (path === "/api/v1/tenants/teste/churches") return [matriz];
    if (path === "/api/v1/tenants/teste/theme") return { managed: true, theme: null };
    if (path === "/api/v1/admin/tenants/teste/events/initial-masses") return [];
    if (path === "/api/v1/admin/tenants/teste/links") return [];
    return undefined;
  });
});

it("personaliza o tema do portal sem alterar o modelo de links", async () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Estilo" }));
  fireEvent.click(await screen.findByRole("button", { name: "Azul profundo" }));
  fireEvent.click(screen.getByRole("button", { name: "Salvar aparência e continuar" }));
  expect(await screen.findByRole("heading", { name: "Seu site está quase no ar!" })).toBeVisible();
  expect(apiFetch).toHaveBeenCalledWith("/api/v1/admin/tenants/teste/theme", { method: "PUT", body: JSON.stringify({ primary: "#264D78", accent: "#CADBEC", canvas: "#F2F5F9" }) });
  expect(vi.mocked(apiFetch).mock.calls.some(([path]) => path === "/api/v1/admin/tenants/teste")).toBe(false);
});

function show(initial = data) {
  return render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>
    <FreeOnboardingGuide slug="teste" name={parish.name} data={initial} publish={vi.fn()} pending={false} failed={false}/>
  </MemoryRouter></QueryClientProvider>);
}

it("mantém os horários preenchidos após retomar e envia uma agenda semanal num único lote", async () => {
  const initial = { ...data, setup: { hasMatriz: true, hasEvent: false, hasChannel: false } };
  const { unmount } = show(initial);
  fireEvent.click(await screen.findByRole("button", { name: "Horário da missa 1" }));
  fireEvent.click(screen.getByRole("button", { name: "07:00" }));
  fireEvent.click(screen.getByRole("button", { name: "Adicionar outro horário" }));
  fireEvent.click(screen.getByRole("button", { name: "Horário da missa 2" }));
  fireEvent.click(screen.getByRole("button", { name: "19:00" }));
  unmount();
  show(initial);
  expect(screen.getByRole("button", { name: "Horário da missa 1" })).toHaveTextContent("07:00");
  expect(screen.getByRole("button", { name: "Horário da missa 2" })).toHaveTextContent("19:00");
  await waitFor(() => expect(screen.getByRole("button", { name: "Salvar horários e continuar" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "Salvar horários e continuar" }));
  expect(await screen.findByRole("heading", { name: "Contato da secretaria" })).toBeVisible();
  const requests = vi.mocked(apiFetch).mock.calls.filter(([path]) => path.endsWith("/events/initial-masses"));
  expect(requests).toHaveLength(1);
  expect(JSON.parse(String(requests[0][1]?.body))).toEqual([
    expect.objectContaining({ type: "missa", repeat: "weekly", repeatWeekdays: [0], location: "Igreja Matriz" }),
    expect.objectContaining({ type: "missa", repeat: "weekly", repeatWeekdays: [0], location: "Igreja Matriz" }),
  ]);
});

it("permite revisar mesmo sem completar etapas e mantém publicação bloqueada sem confirmação", () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
  expect(screen.getByRole("heading", { name: "Seu site está quase no ar!" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Publicar assim mesmo" })).toBeDisabled();
  expect(screen.getByText(/Recomendamos cadastrar a Matriz/)).toBeVisible();
});

it("permite escolher um dia e um horário específico diretamente no cartão da missa", async () => {
  show({ ...data, setup: { hasMatriz: true, hasEvent: false, hasChannel: false } });
  fireEvent.click(await screen.findByRole("button", { name: "Dia da missa 1" }));
  fireEvent.click(screen.getByRole("button", { name: "Quarta" }));
  expect(screen.getByRole("button", { name: "Dia da missa 1" })).toHaveTextContent("Quarta");
  fireEvent.click(screen.getByRole("button", { name: "Horário da missa 1" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Outro horário (24h)"), { target: { value: "1847" } });
  fireEvent.click(screen.getByRole("button", { name: "Aplicar" }));
  expect(screen.getByRole("button", { name: "Horário da missa 1" })).toHaveTextContent("18:47");
});

it("calcula a próxima missa pelo horário da paróquia e rejeita duplicatas", () => {
  const sunday = new Date("2026-12-20T15:00:00Z");
  expect(massSchedule([{ day: 0, time: "07:00" }], "Matriz", sunday)[0].start).toBe("2026-12-27T07:00:00");
  expect(() => massSchedule([{ day: 0, time: "07:00" }, { day: 0, time: "07:00" }], "Matriz", sunday)).toThrow(/iguais/);
});

it("libera a ativação do plano pago no final do onboarding apenas após confirmar o e-mail", async () => {
  savePendingPlan("teste", { plan: "pro", cycle: "monthly" });
  const unverified = show(data);
  fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
  expect(screen.getByText(/Após confirmar seu e-mail, você poderá ativar o plano/)).toBeVisible();
  expect(screen.queryByLabelText("CPF ou CNPJ")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Publicar no Gratuito" })).toBeDisabled();
  unverified.unmount();

  vi.mocked(apiFetch).mockImplementation(async (path) => {
    if (path === "/api/v1/tenants/teste") return parish;
    if (path === "/api/v1/tenants/teste/churches") return [matriz];
    if (path === "/api/v1/tenants/teste/theme") return { managed: true, theme: null };
    if (path === "/api/v1/admin/tenants/teste/subscription") return null;
    return undefined;
  });
  show({ ...data, emailVerified: true });
  fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
  fireEvent.click(await screen.findByRole("button", { name: "Ativar plano Pro" }));
  expect(await screen.findByText(/Ative o plano Pro para concluir/)).toBeVisible();
  expect(await screen.findByLabelText("CPF ou CNPJ")).toBeVisible();
  expect(screen.getByRole("button", { name: "Publicar no Gratuito" })).toBeInTheDocument();
});

it("fecha o menu Ver etapas ao clicar fora ou pressionar Escape devolvendo o foco", () => {
  show();
  const summary = screen.getByText("Ver etapas").closest("summary")!;
  const details = summary.closest("details")!;

  fireEvent.click(summary);
  expect(details.open).toBe(true);
  fireEvent.mouseDown(document.body);
  expect(details.open).toBe(false);

  fireEvent.click(summary);
  expect(details.open).toBe(true);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(details.open).toBe(false);
  expect(summary).toHaveFocus();
});

it("não transfere o seletor aberto para outra linha ao remover a primeira missa", async () => {
  show({ ...data, setup: { hasMatriz: true, hasEvent: false, hasChannel: false } });
  await screen.findByRole("button", { name: "Horário da missa 1" });
  fireEvent.click(screen.getByRole("button", { name: "Adicionar outro horário" }));
  fireEvent.click(screen.getByRole("button", { name: "Horário da missa 2" }));
  fireEvent.click(screen.getByRole("button", { name: "19:00" }));

  fireEvent.click(screen.getByRole("button", { name: "Horário da missa 1" }));
  expect(screen.getByRole("button", { name: "Horário da missa 1" })).toHaveAttribute("aria-expanded", "true");

  fireEvent.click(screen.getByRole("button", { name: "Remover horário 1" }));
  const remaining = screen.getByRole("button", { name: "Horário da missa 1" });
  expect(remaining).toHaveTextContent("19:00");
  expect(remaining).toHaveAttribute("aria-expanded", "false");
});
