import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AdminPageHeader } from "./AdminPageHeader";

describe("shared admin header", () => {
  it("shows the page title, description and public destination", () => {
    render(<MemoryRouter initialEntries={["/sao-jose/admin/site/canais"]}><Routes>
      <Route path="/:tenantSlug/admin">
        <Route path="site/canais" element={<AdminPageHeader showBack title="Canais oficiais" description="Gerencie os canais da paróquia." publicHref="/links/sao-jose" />} />
      </Route>
    </Routes></MemoryRouter>);
    expect(screen.getByRole("heading", { level: 1, name: "Canais oficiais" })).not.toHaveClass("sr-only");
    expect(screen.getByText("Gerencie os canais da paróquia.")).toBeVisible();
    const header = document.querySelector<HTMLElement>("[data-admin-page-header]")!;
    expect(within(header).getByRole("link", { name: "Voltar para Site público" })).toHaveAttribute("href", "/sao-jose/admin/site");
    expect(within(header).getByRole("link", { name: "Ver site público" })).toHaveAttribute("href", "/links/sao-jose");
  });

});
