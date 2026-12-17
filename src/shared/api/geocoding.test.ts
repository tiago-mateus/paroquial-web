import { afterEach, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

it("normaliza a busca e mantém a preferência regional sem restringir o Brasil", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
  vi.stubGlobal("fetch", fetchMock);
  const { searchPlaces } = await import("./geocoding");
  await searchPlaces("  Igreja   São José, Campinas  ", { near: { latitude: -22.9, longitude: -47.1 } });
  const url = new URL(fetchMock.mock.calls[0][0]);
  expect(url.searchParams.get("q")).toBe("Igreja São José, Campinas");
  expect(url.searchParams.get("countrycodes")).toBe("br");
  expect(url.searchParams.has("viewbox")).toBe(true);
  expect(url.searchParams.has("bounded")).toBe(false);
});

it("não consulta entradas curtas nem envia uma referência regional inválida", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
  vi.stubGlobal("fetch", fetchMock);
  const { searchPlaces } = await import("./geocoding");
  expect(await searchPlaces(" a ")).toEqual([]);
  expect(fetchMock).not.toHaveBeenCalled();
  await searchPlaces("Campinas", { near: { latitude: NaN, longitude: -47 } });
  expect(new URL(fetchMock.mock.calls[0][0]).searchParams.has("viewbox")).toBe(false);
});

it("descarta resultados sem coordenadas válidas antes de abrir o mapa", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => [
    { place_id: 1, lat: "", lon: "", display_name: "Sem ponto" },
    { place_id: 2, lat: "91", lon: "0", display_name: "Fora do mapa" },
    { place_id: 3, lat: "-22.9", lon: "-47.1", display_name: "Campinas" },
  ] }));
  const { searchPlaces } = await import("./geocoding");
  expect(await searchPlaces("Campinas")).toEqual([expect.objectContaining({ id: "3", latitude: -22.9, longitude: -47.1 })]);
});

it("agrupa endereços iguais próximos e preserva pontos distintos", async () => {
  const place = { lon: "-46.63", name: "Praça da Sé", display_name: "Praça da Sé, São Paulo" };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => [
    { ...place, place_id: 1, lat: "-23.55" },
    { ...place, place_id: 2, lat: "-23.5502" },
    { ...place, place_id: 3, lat: "-23.553" },
  ] }));
  const { searchPlaces } = await import("./geocoding");
  expect((await searchPlaces("Praça da Sé")).map(place => place.id)).toEqual(["1", "3"]);
});
