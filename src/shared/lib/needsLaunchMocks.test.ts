import { describe, expect, it } from "vitest";
import { needsLaunchMocks } from "./needsLaunchMocks";

const migrated = { events: true, churches: true, highlights: true };

describe("launch data", () => {
  it("leaves commercial and login routes independent of mocks", () => {
    expect(needsLaunchMocks("", "", migrated)).toBe(false);
  });

  it("does not load mocks on an integrated deployment, including an address changed by the parish", () => {
    expect(needsLaunchMocks("sao-jose", "sao-jose", migrated)).toBe(false);
    expect(needsLaunchMocks("novo-sao-jose", "sao-jose", migrated)).toBe(false);
  });

  it("keeps mocks for demo and for resources that have not migrated", () => {
    expect(needsLaunchMocks("sao-jose", "", migrated)).toBe(true);
    expect(needsLaunchMocks("sao-jose", "endereco/invalido", migrated)).toBe(true);
    for (const resource of ["events", "churches", "highlights"] as const) {
      expect(needsLaunchMocks("sao-jose", "sao-jose", { ...migrated, [resource]: false })).toBe(true);
    }
  });
});
