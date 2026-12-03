import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Map as LeafletMap } from "leaflet";
import { describe, expect, it, vi } from "vitest";
import { churches } from "../../mocks/data/churches";
import ChurchesMapInner from "./ChurchesMapInner";

// Keep the real Leaflet lifecycle; WebGL rendering is unrelated to teardown.
vi.mock("./ChurchLightMapLayer", () => ({ ChurchLightMapLayer: () => null }));

describe("ChurchesMapInner", () => {
  it("ajusta o destino da animação quando a altura do carrossel muda", () => {
    const panTo = vi.spyOn(LeafletMap.prototype, "panTo");
    try {
      const props = { churches, focusSelection: true, onSelect: vi.fn(), onSelectGroup: vi.fn() };
      const { rerender } = render(<ChurchesMapInner {...props} selectedId="church-sj-matriz" carouselHeight={173} />);

      rerender(<ChurchesMapInner {...props} selectedId="church-sj-fatima" carouselHeight={173} />);
      const firstTarget = panTo.mock.lastCall?.[0];
      expect(panTo).toHaveBeenLastCalledWith(expect.objectContaining({ lng: expect.closeTo(-46.6424, 6) }), expect.objectContaining({ animate: true }));

      rerender(<ChurchesMapInner {...props} selectedId="church-sj-fatima" carouselHeight={285} />);
      expect(panTo).toHaveBeenCalledTimes(2);
      expect(panTo).toHaveBeenLastCalledWith(expect.objectContaining({ lng: expect.closeTo(-46.6424, 6) }), expect.objectContaining({ animate: true }));
      expect(panTo.mock.lastCall?.[0]).not.toEqual(firstTarget);
    } finally {
      panTo.mockRestore();
    }
  });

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
