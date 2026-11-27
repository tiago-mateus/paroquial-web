import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { churches } from "../../mocks/data/churches";
import ChurchesMapInner from "./ChurchesMapInner";

// Keep the real Leaflet lifecycle; WebGL rendering is unrelated to teardown.
vi.mock("./ChurchLightMapLayer", () => ({ ChurchLightMapLayer: () => null }));

describe("ChurchesMapInner", () => {
  it("permite sair do mapa com uma igreja selecionada e animação ativa", async () => {
    const { container, unmount } = render(
      <ChurchesMapInner
        churches={churches.filter((church) => church.tenantSlug === "sao-jose")}
        selectedId="church-sj-fatima"
        focusSelection
        onSelect={vi.fn()}
        onSelectGroup={vi.fn()}
      />,
    );

    await waitFor(() => expect(container.querySelector(".leaflet-map-pane")).not.toBeNull());

    expect(() => unmount()).not.toThrow();
    expect(container.querySelector(".leaflet-container")).toBeNull();
  });
});

 it("mostra igrejas próximas separadamente no mapa público", () => {
  const nearby = churches.slice(0, 2).map((church, index) => ({ ...church, id: "nearby-" + index, nome: "Igreja próxima " + index, latitude: -3.97 + index * 0.0001, longitude: -38.52 }));
  const onSelect = vi.fn();
  const { container } = render(<ChurchesMapInner churches={nearby} onSelect={onSelect} onSelectGroup={vi.fn()} />);
  expect(container.querySelectorAll(".church-map-cluster")).toHaveLength(0);
  expect(container.querySelectorAll(".church-map-pin")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: /Igreja próxima 0/ }));
  expect(onSelect).toHaveBeenCalledWith(nearby[0]);
});
