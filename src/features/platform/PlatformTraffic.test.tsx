import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlatformTraffic } from "./PlatformTraffic";
import { apiFetch } from "../../shared/api/http";

vi.mock("../../shared/api/http", () => ({ apiFetch: vi.fn() }));
const request = vi.mocked(apiFetch);
const sample = {
  days: 1, scope: "unmarked", page: 1, pageSize: 25,
  summary: { views: 11, visitors: 5, newVisitors: 4, returningVisitors: 1, signupStarts: 1, signupVisitors: 1, markedViews: 1 },
  timeline: [{ bucket:"12:00", views:3, visitors:2, starts:1, interactions:0 }],
  origins: [{ channel:"direct", visitors:4, views:10, started:1 },{ channel:"google",visitors:1,views:1,started:0 }],
  devices: [{ device:"unknown",visitors:5 }],
  journeys: [{ number:1, views:6, starts:0, interactions:0, returning:true, device:"unknown", channel:"direct", firstView:"2026-12-25T02:47", lastView:"2026-12-25T11:30" }],
};

function mount() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions:{ queries:{ retry:false } } })}><PlatformTraffic/></QueryClientProvider>);
}
describe("tráfego comercial", () => {
  beforeEach(() => { localStorage.clear(); request.mockReset(); request.mockResolvedValue(sample); });
  it("separa visualizações de visitantes, expande detalhes e envia os filtros", async () => {
    mount();
    expect(await screen.findByText("Visualizações")).toBeInTheDocument();
    expect(screen.getByText("Visitantes distintos")).toBeInTheDocument();
    expect(screen.getByText("Direto ou origem não identificada")).toBeInTheDocument();
    expect(screen.getByText("Visitante 1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:/12:00/}));
    expect(screen.getByText("3 visualizações · 2 visitantes · 1 início de cadastro · 0 interações")).toBeInTheDocument();
    expect(request).toHaveBeenCalledWith(expect.stringContaining("days=1&scope=unmarked"), expect.anything());
    fireEvent.click(screen.getByRole("button",{name:"7d"}));
    await waitFor(()=>expect(request).toHaveBeenCalledWith(expect.stringContaining("days=7&scope=unmarked"),expect.anything()));
    fireEvent.change(screen.getByRole("combobox",{name:"Tráfego"}),{target:{value:"marked"}});
    await waitFor(()=>expect(request).toHaveBeenCalledWith(expect.stringContaining("days=7&scope=marked"),expect.anything()));
    fireEvent.click(await screen.findByRole("checkbox",{name:/Marcar este navegador/}));
    expect(localStorage.getItem("paroquial:analytics:internal")).toBe("1");
  });
  it("trata ausência de registros e permite recuperar uma falha", async () => {
    request.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ ...sample, summary:{views:0,visitors:0,newVisitors:0,returningVisitors:0,signupStarts:0,signupVisitors:0,markedViews:0},timeline:[],origins:[],journeys:[],devices:[] });
    mount();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível consultar os acessos");
    fireEvent.click(screen.getByRole("button",{name:"Tentar novamente"}));
    expect(await screen.findByText("Nenhuma visita neste período.")).toBeInTheDocument();
  });
});
