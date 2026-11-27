import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MapLoadBoundary } from "./MapLoadBoundary";
function FailedMap(): never { throw new Error("Failed to fetch dynamically imported module: internal-file.js"); }
it("mantém o card utilizável e substitui a falha técnica do mapa por recuperação", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    render(<><MapLoadBoundary><FailedMap /></MapLoadBoundary><button>Editar igreja</button></>);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar o mapa");
    expect(screen.getByRole("button", { name: "Atualizar página" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Editar igreja" })).toBeEnabled();
    expect(screen.queryByText(/internal-file/)).not.toBeInTheDocument();
  } finally { log.mockRestore(); }
});
