import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LandingPage } from "./LandingPage";

describe("Página de apresentação", () => {
  it("exibe o total anual e preserva o ciclo e o plano ao registrar interesse", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    const plans = screen.getByRole("region", { name: "Planos para a sua paróquia" });
    const premium = within(plans).getByRole("article", { name: "Premium" });
    const choose = within(premium).getByRole("link", { name: "Escolher Premium" });
    expect(choose).toHaveAttribute("href", "/assinar/interesse?plano=premium&ciclo=monthly");
    fireEvent.click(within(plans).getByRole("radio", { name: "Anual" }));
    expect(choose).toHaveAttribute("href", "/assinar/interesse?plano=premium&ciclo=annual");
    expect(premium).toHaveTextContent(/40,83/);
    expect(premium).toHaveTextContent(/490,00 cobrados por ano/);
    expect(premium).toHaveTextContent(/108,80 por ano/);
    expect(within(plans).getByRole("link", { name: "Solicitar o Gratuito" })).toHaveAttribute("href", "/assinar/interesse?plano=free&ciclo=annual");
  });

  it("oferece demonstração e um contato dedicado para instituições", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.getByRole("link", { name: "Abrir agenda de demonstração" })).toHaveAttribute("href", "/calendario/sao-jose?origem=demonstracao");
    const href = screen.getByRole("link", { name: "Conversar sobre uma solução institucional" }).getAttribute("href")!;
    expect(new URL(href).searchParams.get("text")).toContain("solução institucional");
  });
});
