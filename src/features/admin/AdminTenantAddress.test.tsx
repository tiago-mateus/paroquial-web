import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AdminTenantAddress } from "./AdminTenantAddress";

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });
function setup(disabled = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  client.setQueryData(["session"], { adminTenants: [{ id: "stable-id", slug: "sao-jose" }] });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/sao-jose/admin/paroquia/publicacao"]}><Routes>
    <Route path="/sao-jose/admin/paroquia/publicacao" element={<AdminTenantAddress tenantSlug="sao-jose" disabled={disabled} />} />
    <Route path="/novo-endereco/admin/paroquia/publicacao" element={<p>Novo painel</p>} />
  </Routes></MemoryRouter></QueryClientProvider>);
  return client;
}
it("revisa antes de gravar, mantém a identidade e redireciona após sucesso", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ id: "stable-id", slug: "novo-endereco", name: "São José" }));
  vi.stubGlobal("fetch", fetchMock);
  localStorage.setItem("paroquial-theme:sao-jose", '{"primary":"#123456"}');
  const client = setup();
  fireEvent.change(screen.getByLabelText("Identificador da paróquia"), { target: { value: "novo-endereco" } });
  fireEvent.click(screen.getByRole("button", { name: "Revisar alteração" }));
  expect(fetchMock).not.toHaveBeenCalled();
  expect(screen.getByText("Confirmar novo endereço?")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar novo endereço" }));
  expect(await screen.findByText("Novo painel")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/admin/tenants/sao-jose/slug"), expect.objectContaining({ method: "PUT", body: JSON.stringify({ slug: "novo-endereco" }) }));
  expect(client.getQueryData(["session"])).toMatchObject({ adminTenants: [{ id: "stable-id", slug: "novo-endereco" }] });
  expect(localStorage.getItem("paroquial-theme:novo-endereco")).toContain("#123456");
});
it("mantém o identificador digitado e permite corrigir conflito", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ code: "SLUG_TAKEN" }, { status: 409 })));
  setup();
  const input = screen.getByLabelText("Identificador da paróquia");
  fireEvent.change(input, { target: { value: "ocupado" } });
  fireEvent.click(screen.getByRole("button", { name: "Revisar alteração" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar novo endereço" }));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Este identificador já está em uso"));
  expect(input).toHaveValue("ocupado");
  fireEvent.change(input, { target: { value: "outro-endereco" } });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Revisar alteração" })).toBeEnabled();
});
it.each(["login", "São José", "-invalido", "invalido-", "a--b"])("bloqueia identificador inválido ou reservado: %s", slug => {
  setup(); fireEvent.change(screen.getByLabelText("Identificador da paróquia"), { target: { value: slug } });
  expect(screen.getByRole("button", { name: "Revisar alteração" })).toBeDisabled();
  expect(screen.getByRole("alert")).toBeInTheDocument();
});
it("exige salvar o perfil pendente antes de mudar o endereço", () => {
  setup(true); expect(screen.getByLabelText("Identificador da paróquia")).toBeDisabled();
});
