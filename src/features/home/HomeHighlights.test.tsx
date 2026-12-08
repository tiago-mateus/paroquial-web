import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeHighlights } from "./HomeHighlights";

const banners = [{ id: "feast", titulo: "Festa do Padroeiro", link: "https://example.org/festa" }, { id: "campaign", titulo: "Campanha do Agasalho" }];
const reading = { data: "2026-11-27", referencia: "Lc 21,29-33", liturgia: "6ª feira da 34ª Semana do Tempo Comum", cor: "Verde", trecho: "O céu e a terra passarão, mas as minhas palavras não hão de passar." };
beforeEach(() => { vi.useFakeTimers(); vi.spyOn(document, "hidden", "get").mockReturnValue(false); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
function renderHighlights() { return render(<HomeHighlights banners={banners} includeLiturgy reading={reading} />); }
function expectActive(index: number, title: string) {
  expect(screen.getByRole("button", { name: `Exibir comunicado ${index}: ${title}` })).toHaveAttribute("aria-current", "true");
}

describe("HomeHighlights", () => {
  it("mistura a foto com o degradê e preserva a paleta se a imagem falhar", () => {
    const background = "linear-gradient(135deg, #0369a1, #164e63)";
    const { container } = render(<HomeHighlights banners={[{ ...banners[0], bgImg: "https://example.com/foto.jpg", bgColor: background }]} />);
    const image = container.querySelector("img")!;
    const layer = image.nextElementSibling?.querySelector("span[aria-hidden]");
    expect(layer).toHaveStyle({ background });
    fireEvent.error(image);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("heading", { name: "Festa do Padroeiro" }).parentElement?.parentElement).toHaveStyle({ background });
  });


  it("mantém a liturgia fora da rotação e limita os controles aos comunicados", () => {
    renderHighlights();
    const carousel = screen.getByRole("region", { name: "Comunicados da comunidade" });
    expect(within(carousel).queryByRole("link", { name: /Acompanhar Liturgia diária/ })).not.toBeInTheDocument();
    expectActive(1, "Festa do Padroeiro");
    act(() => vi.advanceTimersByTime(6000));
    expectActive(2, "Campanha do Agasalho");
    expect(screen.getByRole("link", { name: /Acompanhar Liturgia diária, Evangelho do dia · Lucas 21,29-33/ })).toBeVisible();
    act(() => vi.advanceTimersByTime(6000));
    expectActive(1, "Festa do Padroeiro");
  });
  it("permite pausar e retomar a rotação", () => {
    renderHighlights();
    fireEvent.click(screen.getByRole("button", { name: "Pausar comunicados automáticos" }));
    act(() => vi.advanceTimersByTime(12000));
    expectActive(1, "Festa do Padroeiro");
    fireEvent.click(screen.getByRole("button", { name: "Retomar comunicados automáticos" }));
    act(() => vi.advanceTimersByTime(6000));
    expectActive(2, "Campanha do Agasalho");
  });
  it("interrompe a rotação ao navegar manualmente ou focar um comunicado", () => {
    renderHighlights();
    fireEvent.click(screen.getByRole("button", { name: "Exibir próximo comunicado" }));
    act(() => vi.advanceTimersByTime(12000));
    expectActive(2, "Campanha do Agasalho");
    fireEvent.click(screen.getByRole("button", { name: "Retomar comunicados automáticos" }));
    fireEvent.focus(screen.getByRole("link", { name: /Saiba mais sobre Festa/ }));
    act(() => vi.advanceTimersByTime(12000));
    expectActive(1, "Festa do Padroeiro");
    expect(screen.getByRole("button", { name: "Retomar comunicados automáticos" })).toBeInTheDocument();
  });
  it("respeita movimento reduzido e páginas em segundo plano", () => {
    const matchMedia = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation(query => ({ ...matchMedia(query), matches: query.includes("prefers-reduced-motion") }));
    renderHighlights();
    act(() => vi.advanceTimersByTime(12000));
    expectActive(1, "Festa do Padroeiro");
    vi.mocked(window.matchMedia).mockImplementation(matchMedia);
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => vi.advanceTimersByTime(12000));
    expectActive(1, "Festa do Padroeiro");
  });
  it("usa um único link com referência e semana litúrgica", () => {
    render(<HomeHighlights banners={[]} includeLiturgy reading={reading} />);
    const link = screen.getByRole("link", { name: /Acompanhar Liturgia diária/ });
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link).toHaveAttribute("href", "https://liturgiadiaria.edicoescnbb.com.br");
    expect(link).toHaveAttribute("target", "_blank");
    expect(within(link).getByRole("heading", { name: "Liturgia diária" })).toBeInTheDocument();
    expect(link).toHaveAccessibleName(/Evangelho do dia · Lucas 21,29-33/);
    expect(within(link).getByText("Evangelho do dia · Lucas 21,29-33")).toBeInTheDocument();
    expect(within(link).getByText("34ª Semana do Tempo Comum")).toBeInTheDocument();
    expect(within(link).queryByText("Leitura completa na CNBB")).not.toBeInTheDocument();
    expect(within(link).queryByText(reading.trecho, { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByText(/Cor litúrgica/)).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Comunicados da comunidade" })).not.toBeInTheDocument();
  });
  it("destaca apenas a referência quando não há trecho e usa a cor da celebração", () => {
    const { container } = render(<HomeHighlights banners={[]} includeLiturgy reading={{ ...reading, trecho: undefined, cor: "Branco" }} />);
    expect(screen.getByText("Evangelho do dia · Lucas 21,29-33")).toBeInTheDocument();
    expect(container.querySelector("blockquote")).toBeNull();
    expect(container.querySelector("[data-liturgy-color]")).toHaveAttribute("data-liturgy-color", "branco");
  });
  it("preserva o nome de uma solenidade sem deduzir uma semana pela cor", () => {
    render(<HomeHighlights banners={[]} includeLiturgy reading={{ ...reading, liturgia: "Nosso Senhor Jesus Cristo, Rei do Universo", cor: "Branco" }} />);
    expect(screen.getByText("Nosso Senhor Jesus Cristo, Rei do Universo")).toBeInTheDocument();
    expect(screen.queryByText("34ª Semana do Tempo Comum")).not.toBeInTheDocument();
  });
  it.each(["loading", "error", "ready"] as const)("trata %s sem leitura e preserva acesso à CNBB", status => {
    const { container } = render(<HomeHighlights banners={[]} includeLiturgy readingStatus={status} />);
    expect(screen.getByRole("status")).toHaveTextContent(status === "loading" ? "Carregando" : status === "error" ? "Liturgia indisponível" : "ainda não disponível");
    const link = screen.getByRole("link", { name: status === "loading" ? /Acompanhar Liturgia diária/ : /Liturgia diária, consultar na CNBB/ });
    expect(link).toHaveAttribute("href", "https://liturgiadiaria.edicoescnbb.com.br");
    expect(within(link).getByRole("heading", { name: "Liturgia diária" })).toBeInTheDocument();
    expect(container.querySelector("[data-liturgy-color]")).toHaveAttribute("data-liturgy-color", "neutro");
  });
});
