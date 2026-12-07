import { describe, expect, it } from "vitest";
import { isLaunchMockRequest, needsLaunchMocks } from "./needsLaunchMocks";

describe("launch data", () => {
  it("leaves commercial and login routes independent of mocks", () => {
    expect(needsLaunchMocks("", "")).toBe(false);
  });

  it("does not load mocks on an integrated deployment, including an address changed by the parish", () => {
    expect(needsLaunchMocks("sao-jose", "sao-jose")).toBe(false);
    expect(needsLaunchMocks("novo-sao-jose", "sao-jose")).toBe(false);
  });

  it("keeps mocks scoped to the demonstration parish even after navigation", () => {
    expect(needsLaunchMocks("sao-jose", "paroquiaitaitinga")).toBe(true);
    expect(isLaunchMockRequest("/api/v1/admin/tenants/sao-jose/events", "")).toBe(true);
    expect(isLaunchMockRequest("/api/v1/tenants/sao-jose", "")).toBe(true);
    expect(isLaunchMockRequest("/api/v1/tenants/paroquiaitaitinga/events", "")).toBe(false);
    expect(isLaunchMockRequest("/api/v1/auth/me", "")).toBe(false);
    expect(isLaunchMockRequest("/api/v1/tenants/sao-jose", "sao-jose")).toBe(false);
  });
});
