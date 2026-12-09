import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LandingPage } from "./LandingPage";

describe("Página de apresentação", () => {
  it("exibe o total anual e preserva o ciclo e o plano ao registrar interesse", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    const plans = screen.getByRole("region", { name: "Planos para a sua paróquia" });
    const premium = within(plans).getByRole("article", { name: "Premium" });
    expect(within(plans).queryByRole("radio")).not.toBeInTheDocument();
    expect(within(premium).getByRole("link", { name: "Registrar interesse no mensal" })).toHaveAttribute("href", "/assinar/interesse?plano=premium&ciclo=monthly");
    expect(within(premium).getByRole("link", { name: "Registrar interesse no anual" })).toHaveAttribute("href", "/assinar/interesse?plano=premium&ciclo=annual");
    expect(premium).toHaveTextContent(/49,90 por mês/);
    expect(premium).toHaveTextContent(/490,00 cobrados por ano/);
    expect(premium).toHaveTextContent(/108,80 \(18,17%\)/);
    expect(within(plans).getByRole("link", { name: "Solicitar o Gratuito" })).toHaveAttribute("href", "/assinar/interesse?plano=free&ciclo=monthly");
  });

  it("oferece demonstração e um contato dedicado para instituições", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Abrir agenda de demonstração" })).toHaveAttribute("href", "/calendario/sao-jose?origem=demonstracao");
    expect(screen.getByRole("link", { name: "Ver uma paróquia funcionando" })).toHaveAttribute("href", "/inicio/paroquiaitaitinga");
    expect(screen.getByRole("link", { name: "Abrir a Agenda de Itaitinga" })).toHaveAttribute("href", "/calendario/paroquiaitaitinga");
    const href = screen.getByRole("link", { name: "Conversar sobre o Institucional" }).getAttribute("href")!;
    expect(new URL(href).searchParams.get("text")).toContain("solução institucional");
  });
});
