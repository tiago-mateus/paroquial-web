import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { churches } from "../../mocks/data/churches";
import AdminChurchesMapInner from "./AdminChurchesMapInner";

vi.mock("../churches/ChurchLightMapLayer", () => ({ ChurchLightMapLayer: () => null }));

it("mantém marcadores individuais para igrejas próximas no administrativo", () => {
  const nearby = churches.slice(0, 2).map((church, index) => ({ ...church, id: `nearby-${index}`, nome: `Igreja próxima ${index}`, latitude: -3.97 + index * 0.0001, longitude: -38.52 }));
  const onSelect = vi.fn();
  const { container } = render(<AdminChurchesMapInner churches={nearby} overviewKey={0} mapStyle="light" onSelect={onSelect} onSelectGroup={vi.fn()} />);
  expect(container.querySelectorAll(".church-map-cluster")).toHaveLength(0);
  expect(container.querySelectorAll(".church-map-pin")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: /Igreja próxima 0/ }));
  expect(onSelect).toHaveBeenCalledWith(nearby[0]);
});

it("usa o mesmo ícone em todos os tipos e destaca a seleção", () => {
  const types = ["matriz", "capela", "comunidade"];
  const items = types.map((tipo, index) => ({ ...churches[0], id: "type-" + index, tipo, latitude: -3.97 + index * 0.001, longitude: -38.52 }));
  const { container } = render(<AdminChurchesMapInner churches={items} selectedId="type-0" overviewKey={0} mapStyle="light" onSelect={vi.fn()} onSelectGroup={vi.fn()} />);
  const markers = types.map(type => container.querySelector('[data-marker-type="' + type + '"]')!);
  const icons = markers.map(marker => marker.querySelector(".church-map-marker")?.innerHTML);
  expect(icons[0]).toBeTruthy();
  expect(new Set(icons).size).toBe(1);
  expect(markers[0]).toHaveClass("church-map-marker--selected");
  expect(markers[1]).not.toHaveClass("church-map-marker--selected");
});
