import { afterEach, describe, expect, it, vi } from "vitest";
import { getCommercialCatalog } from "./catalog.api";

const limits = { channels: 3, events: 30, churches: 1, highlights: 0 };
const offer = (monthly: number, annual: number) => ({ monthly, annual, limits });
const catalog = {
  currency: "BRL", cycles: ["monthly", "annual"],
  plans: {
    free: { ...offer(0, 0), availability: "self_service" },
    basic: offer(2790, 27000), premium: offer(4990, 49000), pro: offer(7990, 79000),
  },
  freeSignup: { version: "test", url: "https://example.test/termos", privacyVersion: "test", privacyUrl: "https://example.test/privacidade" },
};

afterEach(() => vi.unstubAllGlobals());

describe("Catálogo público", () => {
  it("consome os valores inteiros e as condições vindos do servidor", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json(catalog));
    vi.stubGlobal("fetch", fetcher);
    const response = await getCommercialCatalog();
    expect(fetcher).toHaveBeenCalledWith(expect.stringMatching(/\/api\/v1\/commercial\/catalog$/), expect.anything());
    expect(response).toEqual(catalog);
  });

  it("rejeita um Gratuito com cobrança ou condições inválidas", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      ...catalog,
      plans: { ...catalog.plans, free: { ...catalog.plans.free, monthly: 10 } },
    })));
    await expect(getCommercialCatalog()).rejects.toThrow();
  });
});
