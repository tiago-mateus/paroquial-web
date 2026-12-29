import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "../../shared/api/http";
import { clearRecentProductEvents, getRecentProductEvents } from "../../shared/lib/productAnalytics";
import { FreePlanPanel } from "../admin/dashboard/FreePlanPanel";
import { commercialPlans } from "../marketing/commercialCatalog";
import { LoginPage } from "../auth/LoginPage";
import { SelectField } from "../../shared/components/SelectField";
import { FreeSignupPage } from "./FreeSignupPage";
import { SignupPayment } from "./SignupJourney";
import { saveParishDraft } from "./signupDraft";

vi.mock("../../shared/launchMode", async original => ({
  ...await original<typeof import("../../shared/launchMode")>(), freemiumEnabled: true,
}));
vi.mock("../../shared/api/http", async original => ({
  ...await original<typeof import("../../shared/api/http")>(),
  apiFetch: vi.fn(),
}));
const session = { user: { name: "Exemplo", id: "1", email: "teste@example.invalid" }, emailVerified: false,
  adminTenants: [{ name: "Paróquia de Exemplo", slug: "exemplo", role: "admin", id: "1" }] };
const pending = {
  planId: "pro", status: "pending", cycle: "monthly", price: { amount: 4990, currency: "BRL", interval: "month", version: "test" },
  currentPeriodEnd: null, cancelAtPeriodEnd: false, canManage: true, lastInvoiceUrl: "https://sandbox.asaas.com/i/exemplo",
};
const catalog = {
  currency: "BRL", cycles: ["monthly", "annual"],
  plans: { free: { ...commercialPlans[0], availability: "self_service" }, basic: commercialPlans[1], premium: commercialPlans[1], pro: commercialPlans[2] },
  freeSignup: { version: "1", privacyVersion: "1", url: "https://example.invalid/t", privacyUrl: "https://example.invalid/p" },
};
let current: typeof session | null;
let billing: typeof pending | null;
const checkout = vi.fn();
beforeEach(() => {
  sessionStorage.clear();
  current = session;
  billing = null;
  checkout.mockReset();
  clearRecentProductEvents();
  vi.mocked(apiFetch).mockImplementation(async (path, options) => {
    if (path === "/api/v1/auth/me" || path === "/api/v1/auth/login") return current;
    if (path === "/api/v1/commercial/catalog") return catalog;
    if (path === "/api/v1/admin/tenants/exemplo/subscription") return billing;
    if (path.endsWith("/subscription/pix") || path.endsWith("/subscription/boleto")) return null;
    if (path === "/api/v1/admin/tenants/exemplo/subscription/checkout") {
      checkout(JSON.parse(String(options?.body)));
      billing = pending;
      return { status: "pending", invoiceUrl: pending.lastInvoiceUrl, subscriptionId: "test" };
    }
    throw new Error("Rota inesperada " + path);
  });
});

function show(content = <FreeSignupPage />, entry = "/assinar/gratuito?plano=pro&ciclo=monthly") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[entry]}>
    {content}
  </MemoryRouter></QueryClientProvider>);
}

describe("Jornada de contratação", () => {
  it("abre direto no cadastro gratuito sem modal e permite continuar sem cobrança", async () => {
    current = null;
    show(<FreeSignupPage />, "/assinar/gratuito");
    expect(await screen.findByLabelText("Seu nome")).toBeVisible();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Gratuito")).toBeVisible();
    expect(checkout).not.toHaveBeenCalled();
  });

  it("permite escolher o Essencial pelo resumo inline e mantém a jornada de cadastro", async () => {
    current = null;
    show(<FreeSignupPage />, "/assinar/gratuito");
    await screen.findByLabelText("Seu nome");
    fireEvent.click(screen.getByRole("button", { name: "Alterar" }));
    fireEvent.click(screen.getByRole("button", { name: /Essencial/ }));
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login?continuar=cadastro&plano=premium&ciclo=annual");
    expect(checkout).not.toHaveBeenCalled();
  });

  it("mantém o formulário e o link de login ao mudar o plano e o ciclo", async () => {
    current = null;
    show();
    const input = await screen.findByLabelText("Seu nome");
    fireEvent.change(input, { target: { value: "Maria" } });
    fireEvent.click(screen.getByRole("button", { name: "Alterar" }));
    fireEvent.click(screen.getByRole("button", { name: /Anual/ }));
    fireEvent.click(screen.getByRole("button", { name: /Essencial/ }));
    expect(screen.getByLabelText("Seu nome")).toHaveValue("Maria");
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login?continuar=cadastro&plano=premium&ciclo=annual");
  });

  it("redireciona para o painel ao entrar com uma conta que já possui paróquia", async () => {
    current = null;
    show(<Routes>
      <Route path="/assinar/gratuito" element={<FreeSignupPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/exemplo/admin" element={<p>Painel da paróquia</p>} />
    </Routes>);
    fireEvent.click(await screen.findByRole("link", { name: "Entrar" }));
    current = session;
    fireEvent.change(await screen.findByLabelText("E-mail"), { target: { value: "teste@example.invalid" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "valor-de-teste" } });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Painel da paróquia")).toBeInTheDocument();
  });

  it("indica os campos pendentes da paróquia e direciona o foco ao primeiro erro", async () => {
    current = { ...session, adminTenants: [] };
    show();
    const name = await screen.findByLabelText("Nome da paróquia");
    const form = name.closest("form")!;
    fireEvent.submit(form);
    await waitFor(() => expect(name).toHaveFocus());
    expect(name).toHaveAccessibleDescription(/Informe o nome da paróquia/);
    const state = within(form).getByLabelText("Estado (UF)");
    expect(state).toHaveAccessibleDescription(/Selecione o estado/);
    fireEvent.change(name, { target: { value: "Paróquia São José" } });
    expect(name).not.toHaveAttribute("aria-invalid", "true");
    fireEvent.submit(form);
    await waitFor(() => expect(state).toHaveFocus());
  });

  it("mostra a prévia na identificação mesmo sem confirmação do e-mail", async () => {
    current = { ...session, adminTenants: [] };
    show();
    const parishName = await screen.findByLabelText("Nome da paróquia");
    // Campos, prévia do endereço e CTA visíveis desde o início, sem barrinhas.
    expect(screen.getByLabelText("Estado (UF)")).toBeVisible();
    expect(screen.getByLabelText("Cidade")).toBeVisible();
    expect(screen.getByText("Endereço público")).toBeVisible();
    expect(screen.getByText("sua-paroquia")).toBeVisible();
    expect(screen.getByRole("button", { name: "Criar paróquia e começar" })).toBeVisible();
    expect(screen.queryByText("Comece pelo nome")).not.toBeInTheDocument();
    expect(screen.getByText("Etapa 2 de 2")).toBeVisible();
    fireEvent.change(parishName, { target: { value: "Matriz de Exemplo" } });
    expect(screen.getByText("matriz-de-exemplo")).toBeVisible();
    expect(screen.getByText("Endereço público")).toBeVisible();
    expect(screen.getByLabelText("Prévia da paróquia")).toHaveTextContent("Matriz de Exemplo");
    expect(checkout).not.toHaveBeenCalled();
  });

  it("mostra a periodicidade real do plano anual antes do equivalente mensal", async () => {
    current = { ...session, adminTenants: [] };
    show(<FreeSignupPage />, "/assinar/gratuito?plano=premium&ciclo=annual");
    expect(await screen.findByText("Essencial anual")).toBeVisible();
    expect(screen.getByText(/R\$\s*299,00\/ano · equivale a R\$\s*24,92\/mês/)).toBeVisible();
    expect(screen.getByText(/Nenhuma cobrança nesta etapa/)).toBeVisible();
  });

  it("abre a rota pública do slug salvo e devolve o foco ao fechar a prévia", async () => {
    current = { ...session, adminTenants: [] };
    saveParishDraft("1", { values: { name: "Paróquia de Exemplo", state: "CE", city: "Fortaleza", slug: "exemplo" }, step: 0, slugEdited: true });
    const original = vi.mocked(apiFetch).getMockImplementation()!;
    vi.mocked(apiFetch).mockImplementation(async (path, options) => {
      if (path === "/api/v1/freemium/parish") return session;
      if (path.startsWith("/api/v1/freemium/addresses/")) return { available: true };
      return original(path, options);
    });
    show(<FreeSignupPage />, "/assinar/gratuito");
    await waitFor(() => expect(screen.getByLabelText("Nome da paróquia")).toHaveValue("Paróquia de Exemplo"));
    fireEvent.click(screen.getByRole("button", { name: "Criar meu site gratuito" }));
    const trigger = await screen.findByRole("button", { name: "Ver prévia" });
    const overflow = document.body.style.overflow;
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: /Prévia do site de Paróquia de Exemplo/ });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(document.body.style.overflow).toBe("hidden");
    const frame = within(dialog).getByTitle("Site de Paróquia de Exemplo");
    expect(frame).toHaveAttribute("src", "/exemplo?previa=painel");
    expect(frame).toHaveAttribute("data-parish-preview");
    fireEvent.click(within(dialog).getByRole("button", { name: "Fechar prévia" }));
    expect(dialog).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe(overflow);
    expect(trigger).toHaveFocus();
  });

  it("restaura os dados da paróquia e libera novo endereço após conflito de disponibilidade", async () => {
    current = { ...session, adminTenants: [] };
    saveParishDraft("1", { values: { name: "Paróquia de Exemplo", state: "CE", city: "Fortaleza", slug: "exemplo" }, step: 0, slugEdited: true });
    const original = vi.mocked(apiFetch).getMockImplementation()!;
    vi.mocked(apiFetch).mockImplementation(async (path, options) => {
      if (path === "/api/v1/freemium/parish") throw { code: "SLUG_TAKEN", message: "Endereço ocupado" };
      if (path.startsWith("/api/v1/freemium/addresses/")) return { available: true };
      return original(path, options);
    });
    show();
    expect(await screen.findByLabelText("Nome da paróquia")).toHaveValue("Paróquia de Exemplo");
    const button = screen.getByRole("button", { name: "Criar paróquia e começar" });
    fireEvent.submit(button.closest("form")!);
    expect(await screen.findByText("Endereço ocupado")).toBeVisible();
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Endereço público"), { target: { value: "exemplo-fortaleza" } });
    expect(button).toBeEnabled();
  });

  it("gera apenas uma fatura e aguarda confirmação antes das boas-vindas", async () => {
    show(<SignupPayment slug="exemplo" offers={commercialPlans} onContinue={vi.fn()} welcome={<p>Boas-vindas!</p>} />);
    fireEvent.change(await screen.findByLabelText("CPF ou CNPJ"), { target: { value: "12345678901" } });
    const submit = screen.getByRole("button", { name: /Continuar ·/ });
    fireEvent.click(submit);
    fireEvent.click(submit);
    expect(await screen.findByRole("link", { name: /Abrir fatura/ })).toHaveAttribute("href", pending.lastInvoiceUrl);
    expect(checkout).toHaveBeenCalledTimes(1);
    expect(checkout).toHaveBeenCalledWith(expect.objectContaining({ planId: "pro", cycle: "monthly" }));
    expect(screen.queryByText(/Boas-vindas/)).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Verificar pagamento")).toBeEnabled());
    billing = { ...pending, status: "active" };
    fireEvent.click(screen.getByText("Verificar pagamento"));
    expect(await screen.findByText(/Boas-vindas/)).toBeInTheDocument();
    expect(getRecentProductEvents().filter(item => item.event === "plan_converted")).toHaveLength(1);
  });

  it("gera boleto no Paroquial e mostra a linha digitável sem link externo", async () => {
    const original = vi.mocked(apiFetch).getMockImplementation()!;
    const line = "00190000090275928800021932978170187890000005000";
    vi.mocked(apiFetch).mockImplementation(async (path, options) => {
      if (path.endsWith("/subscription/boleto")) return { identificationField: line, barCode: "00191878900000050000000002759288002193297817", dueDate: "2026-12-24", amountCents: 2990 };
      return original(path, options);
    });
    show(<SignupPayment slug="exemplo" offers={commercialPlans} onContinue={vi.fn()} welcome={<p>Boas-vindas!</p>} />);
    fireEvent.change(await screen.findByLabelText("CPF ou CNPJ"), { target: { value: "52998224725" } });
    fireEvent.click(screen.getByRole("radio", { name: "Boleto no Paroquial" }));
    fireEvent.click(screen.getByRole("button", { name: /Continuar ·/ }));
    expect(await screen.findByLabelText("Linha digitável")).toHaveValue(line);
    expect(checkout).toHaveBeenCalledWith(expect.objectContaining({ paymentMethod: "BOLETO" }));
    expect(screen.getByRole("button", { name: "Copiar linha digitável" })).toBeVisible();
    expect(screen.queryByRole("link", { name: /Abrir fatura/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Boas-vindas!")).not.toBeInTheDocument();
  });

  it("retoma pendência sem nova cobrança e recusa destino externo desconhecido", async () => {
    billing = { ...pending, lastInvoiceUrl: "https://example.invalid/invoice" };
    show(<SignupPayment slug="exemplo" offers={commercialPlans} onContinue={vi.fn()} welcome={<p>Boas-vindas!</p>} />);
    expect(await screen.findByText("Verificar pagamento")).toBeInTheDocument();
    expect(screen.queryByText(/Abrir fatura/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("CPF ou CNPJ")).not.toBeInTheDocument();
    expect(checkout).not.toHaveBeenCalled();
  });

  it("não exibe botão Voltar sem efeito na etapa Paróquia quando a conta já foi criada", async () => {
    current = { ...session, adminTenants: [] };
    show();
    expect(await screen.findByRole("heading", { name: "Qual é a sua paróquia?" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Voltar" })).not.toBeInTheDocument();
  });

  it("permite seguir gratuitamente antes de gerar fatura", async () => {
    const onContinue = vi.fn();
    show(<SignupPayment slug="exemplo" offers={commercialPlans} onContinue={onContinue} welcome={<p>Boas-vindas!</p>} />);
    fireEvent.click(await screen.findByRole("button", { name: /Continuar com o plano Gratuito/ }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(checkout).not.toHaveBeenCalled();
  });

  it("mostra os primeiros passos pagos e protege a publicação sem e-mail confirmado", () => {
    show(<FreePlanPanel slug="exemplo" data={{
      plan: "pro", published: false, emailVerified: false,
      usage: { churches: 0, channels: 0, events: 0, highlights: 0 }, limits: commercialPlans[2].limits,
    }} />);
    expect(screen.getByRole("button", { name: "Publicar página" })).toBeDisabled();
  });

  it("atualiza o indicador de progresso da Etapa 0 mantendo os campos visíveis", async () => {
    current = null;
    show(<FreeSignupPage />, "/assinar/gratuito");
    const name = await screen.findByLabelText("Seu nome");
    expect(screen.getByText("Comece pelo seu nome")).toBeVisible();
    expect(screen.getByLabelText("E-mail")).toBeVisible();
    expect(screen.getByLabelText("Senha")).toBeVisible();

    fireEvent.change(name, { target: { value: "Maria Silva" } });
    expect(screen.getByText("Informe seu e-mail")).toBeVisible();

    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "maria@paroquia.org.br" } });
    expect(screen.getByText("Crie uma senha")).toBeVisible();

    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "senha-segura" } });
    expect(screen.getByText("Aceite os termos")).toBeVisible();

    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByText("Tudo pronto!")).toBeVisible();
  });

  it("exibe o nome da paróquia como h1 com foco na tela de boas-vindas", async () => {
    current = { ...session, adminTenants: [] };
    saveParishDraft("1", { values: { name: "Paróquia de Exemplo", state: "CE", city: "Fortaleza", slug: "exemplo" }, step: 0, slugEdited: true });
    const original = vi.mocked(apiFetch).getMockImplementation()!;
    vi.mocked(apiFetch).mockImplementation(async (path, options) => {
      if (path === "/api/v1/freemium/parish") return session;
      if (path.startsWith("/api/v1/freemium/addresses/")) return { available: true };
      return original(path, options);
    });
    show(<FreeSignupPage />, "/assinar/gratuito");
    await waitFor(() => expect(screen.getByLabelText("Nome da paróquia")).toHaveValue("Paróquia de Exemplo"));
    fireEvent.click(screen.getByRole("button", { name: "Criar meu site gratuito" }));
    const mainHeading = await screen.findByRole("heading", { level: 1, name: "Paróquia de Exemplo" });
    expect(mainHeading).toBeVisible();
    await waitFor(() => expect(mainHeading).toHaveFocus());
    expect(screen.getByRole("heading", { level: 2, name: "Quer começar por onde?" })).toBeVisible();
  });

  it("fecha o SelectField quando desabilitado e ao pressionar Tab", () => {
    const options = [{ value: "CE", label: "CE — Ceará" }, { value: "SP", label: "SP — São Paulo" }];
    const { rerender } = render(
      <SelectField id="uf-test" value="" onChange={vi.fn()} options={options} placeholder="Selecione" />,
    );
    const trigger = screen.getByRole("button", { name: "Selecione" });
    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeVisible();

    fireEvent.keyDown(trigger, { key: "Tab" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeVisible();

    fireEvent.blur(trigger, { relatedTarget: null });
    expect(screen.getByRole("listbox")).toBeVisible();

    const outside = document.createElement("button");
    document.body.appendChild(outside);
    fireEvent.blur(trigger, { relatedTarget: outside });
    outside.remove();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("listbox")).toBeVisible();

    rerender(
      <SelectField id="uf-test" value="" onChange={vi.fn()} options={options} placeholder="Selecione" disabled />,
    );
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
