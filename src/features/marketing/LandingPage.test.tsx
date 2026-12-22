import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { freemiumEnabled } from "../../shared/launchMode";
import { clearRecentProductEvents, getRecentProductEvents } from "../../shared/lib/productAnalytics";
import { LandingPage } from "./LandingPage";

describe("Página de apresentação", () => {
  it("registra a entrada na landing e a posição do CTA de cadastro", () => {
    clearRecentProductEvents();
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    const hero = screen.getByRole("region", { name: "O site oficial da sua paróquia, mais perto de cada fiel." });
    fireEvent.click(within(hero).getByRole("link", { name: freemiumEnabled ? "Criar site gratuito" : "Ver planos e começar grátis" }));
    expect(getRecentProductEvents()).toEqual(expect.arrayContaining([
      expect.objectContaining({ event: "landing_viewed" }),
      expect.objectContaining({ event: "landing_cta_clicked", props: { placement: "hero", plan: "free", self_service: freemiumEnabled } }),
    ]));
  });
  it("destaca o começo gratuito e preserva os planos pagos e o gratuito", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    const startLinks = screen.getAllByRole("link", { name: freemiumEnabled ? "Criar site gratuito" : /Ver planos e começar grátis/ });
    expect(startLinks.length).toBeGreaterThanOrEqual(2);
    const plans = screen.getByRole("region", { name: "Planos para a sua paróquia" });
    const cards = within(plans).getAllByRole("article");
    expect(cards.map(card => card.dataset.plan)).toEqual(["free", "premium", "pro"]);
    expect(within(cards[2]).getByRole("link", { name: "Escolher Pro" })).toHaveAttribute(
      "href", freemiumEnabled ? "/assinar/gratuito?plano=pro&ciclo=annual" : "/assinar/interesse?plano=pro&ciclo=annual",
    );
  });

  it("inicia no ciclo anual por padrão e alterna para mensal preservando o ciclo e o plano", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    const plans = screen.getByRole("region", { name: "Planos para a sua paróquia" });
    const essencial = within(plans).getByRole("article", { name: "Essencial" });

    expect(within(essencial).getByRole("link", { name: "Escolher Essencial" })).toHaveAttribute(
      "href",
      freemiumEnabled ? "/assinar/gratuito?plano=premium&ciclo=annual" : "/assinar/interesse?plano=premium&ciclo=annual",
    );
    expect(essencial).toHaveTextContent(/40,83 por mês/);
    expect(essencial).toHaveTextContent(/490,00\/ano/);
    expect(essencial).toHaveTextContent(/Economize R\$ 108,80 por ano/);

    fireEvent.click(within(plans).getByRole("button", { name: "Mensal" }));
    expect(within(essencial).getByRole("link", { name: "Escolher Essencial" })).toHaveAttribute(
      "href",
      freemiumEnabled ? "/assinar/gratuito?plano=premium&ciclo=monthly" : "/assinar/interesse?plano=premium&ciclo=monthly",
    );
    expect(essencial).toHaveTextContent(/49,90 por mês/);

    expect(
      within(plans).getByRole("link", {
        name: freemiumEnabled ? "Criar site gratuito" : "Solicitar plano gratuito",
      }),
    ).toHaveAttribute(
      "href",
      freemiumEnabled ? "/assinar/gratuito" : "/assinar/interesse?plano=free&ciclo=monthly",
    );
  });

  it("exibe capturas reais do aplicativo com ampliação acessível, vídeo e demonstração em Itaitinga", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole("tab", { name: "Igrejas" }));

    const zoomButton = screen.getByRole("button", { name: "Ampliar captura real da tela Igrejas" });
    fireEvent.click(zoomButton);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(zoomButton).toHaveFocus();

    expect(screen.getByRole("link", { name: "Abrir agenda de demonstração" })).toHaveAttribute("href", "/calendario/paroquiaitaitinga?origem=demonstracao");
    expect(screen.getByRole("link", { name: "Abrir mapa de demonstração" })).toHaveAttribute("href", "/igrejas/paroquiaitaitinga");
    expect(screen.getByRole("link", { name: "Abrir canais de demonstração" })).toHaveAttribute("href", "/paroquiaitaitinga");
    expect(screen.getByRole("link", { name: "Ver uma paróquia funcionando" })).toHaveAttribute("href", "/inicio/paroquiaitaitinga");
    expect(screen.getByRole("link", { name: "Explorar paróquia de exemplo" })).toHaveAttribute("href", "/inicio/paroquiaitaitinga");
    expect(screen.getByLabelText("Vídeo de apresentação do Paroquial")).toBeInTheDocument();
    const href = screen.getByRole("link", { name: "Conversar sobre o Institucional" }).getAttribute("href")!;
    expect(new URL(href).searchParams.get("text")).toContain("solução institucional");
  });
});
