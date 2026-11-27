import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AdminPageHeader } from "./AdminPageHeader";

describe("shared admin header", () => {
  it("keeps the accessible heading and navigation without a visible header", () => {
    render(<MemoryRouter initialEntries={["/sao-jose/admin/site/canais"]}><Routes>
      <Route path="/:tenantSlug/admin">
        <Route path="site/canais" element={<AdminPageHeader showBack title="Canais oficiais" publicHref="/links/sao-jose" />} />
      </Route>
    </Routes></MemoryRouter>);
    expect(document.querySelectorAll("header")).toHaveLength(0);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const header = document.querySelector<HTMLElement>("[data-admin-page-header]")!;
    expect(within(header).getByRole("link", { name: "Voltar para Site público" })).toHaveAttribute("href", "/sao-jose/admin/site");
    expect(within(header).queryByRole("link", { name: "Ver site público" })).not.toBeInTheDocument();
  });

});
