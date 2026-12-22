import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LaunchSignupPage } from "./LaunchSignupPage";

function renderForm(plan = "premium") {
  render(<MemoryRouter initialEntries={[`/assinar?plano=${plan}`]}><LaunchSignupPage /></MemoryRouter>);
}

describe("Solicitação pelo WhatsApp", () => {
  it.each([
    ["basic", /Essencial.*29,90/],
    ["premium", /Essencial.*29,90/],
    ["pro", /Pro.*49,90/],
  ])("preserva o plano %s da landing com os valores oficiais", (id, label) => {
    renderForm(id);
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    expect(screen.getByText(/Sem cobrança automática/)).toBeInTheDocument();
    const directHref = screen.getByRole("link", { name: /Falar direto no WhatsApp/ }).getAttribute("href")!;
    expect(new URL(directHref).searchParams.get("text")).toMatch(label);
  });

  it("foca o primeiro campo inválido e associa a mensagem de erro", () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Continuar para o WhatsApp" }));
    const name = screen.getByRole("textbox", { name: "Seu nome" });
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription("Informe o seu nome.");
  });

  it("revisa os dados sem abrir o WhatsApp e permite voltar à edição", () => {
    const open = vi.spyOn(window, "open");
    renderForm("pro");
    fireEvent.change(screen.getByRole("textbox", { name: "Seu nome" }), { target: { value: "Pessoa de teste" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Paróquia e cidade" }), {
      target: { value: "Paróquia de Teste — Fortaleza, CE" },
    });
    expect(screen.queryByRole("link", { name: /Abrir WhatsApp/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continuar para o WhatsApp" }));
    expect(screen.getByRole("heading", { name: "Tudo pronto para enviar" })).toHaveFocus();
    expect(open).not.toHaveBeenCalled();
    const href = screen.getByRole("link", { name: /Abrir WhatsApp/ }).getAttribute("href")!;
    expect(new URL(href).searchParams.get("text")).toMatch(/Plano escolhido: Pro.*49,90/);
    fireEvent.click(screen.getByRole("button", { name: "Editar dados" }));
    expect(screen.getByRole("heading", { name: "Ative o Paroquial na sua paróquia" })).toHaveFocus();
    expect(screen.getByRole("textbox", { name: "Seu nome" })).toHaveValue("Pessoa de teste");
    open.mockRestore();
  });
});
