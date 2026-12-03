import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LaunchSignupPage } from "./LaunchSignupPage";

function renderForm(plan = "premium") {
  render(<MemoryRouter initialEntries={[`/assinar?plano=${plan}`]}><LaunchSignupPage /></MemoryRouter>);
}

describe("Solicitação pelo WhatsApp", () => {
  it.each([
    ["basic", /Básico.*27,90/],
    ["premium", /Premium.*42,50/],
    ["pro", /Pro.*97,90/],
  ])("preserva o plano %s da landing", (id, label) => {
    renderForm(id);
    expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    expect(screen.getByText(/A solicitação não gera cobrança/)).toBeInTheDocument();
  });

  it("foca o primeiro campo inválido e associa o erro e a orientação", () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Revisar solicitação" }));
    const name = screen.getByRole("textbox", { name: "Nome" });
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription("Informe o nome do responsável.");
    expect(screen.getByLabelText("Endereço desejado para a página")).toHaveAccessibleDescription(/paroquial.app\/minha-paroquia.*hífens/);
  });

  it("revisa os dados sem abrir o WhatsApp e permite voltar à edição", () => {
    const open = vi.spyOn(window, "open");
    renderForm("pro");
    for (const [label, value] of [
      ["Nome", "Pessoa de teste"],
      ["E-mail", "teste@example.test"],
      ["Telefone com DDD", "85912345678"],
      ["Nome da paróquia", "Paróquia de Teste"],
      ["Cidade", "Fortaleza"],
    ]) {
      fireEvent.change(screen.getByRole("textbox", { name: label }), { target: { value } });
    }
    fireEvent.click(screen.getByRole("button", { name: "Estado: UF" }));
    fireEvent.click(screen.getByRole("button", { name: /Ceará/ }));
    expect(screen.queryByRole("link", { name: /Abrir WhatsApp/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Revisar solicitação" }));
    expect(screen.getByRole("heading", { name: "Revise sua solicitação" })).toHaveFocus();
    expect(open).not.toHaveBeenCalled();
    const href = screen.getByRole("link", { name: /Abrir WhatsApp/ }).getAttribute("href")!;
    expect(new URL(href).searchParams.get("text")).toMatch(/Plano: Pro.*97,90/);
    fireEvent.click(screen.getByRole("button", { name: "Editar dados" }));
    expect(screen.getByRole("heading", { name: "Solicite sua assinatura" })).toHaveFocus();
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Pessoa de teste");
    open.mockRestore();
  });
});
