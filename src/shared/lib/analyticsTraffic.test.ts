import { describe, expect, it } from "vitest";
import { classifyDevice, isInternalTraffic, setInternalTraffic } from "./analyticsTraffic";

describe("metadados de tráfego", () => {
  it("classifica somente a categoria do dispositivo", () => {
    expect(classifyDevice("Mozilla/5.0 (Linux; Android 13; Mobile)")).toBe("mobile");
    expect(classifyDevice("Mozilla/5.0 (Linux; Android 13)")).toBe("tablet");
    expect(classifyDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 5)).toBe("tablet");
    expect(classifyDevice("Mozilla/5.0 (Windows NT 10.0)")).toBe("desktop");
    expect(classifyDevice("")).toBe("unknown");
  });
  it("permite marcar e desmarcar o próprio navegador", () => {
    localStorage.clear();
    expect(isInternalTraffic()).toBe(false);
    expect(setInternalTraffic(true)).toBe(true);
    expect(isInternalTraffic()).toBe(true);
    expect(setInternalTraffic(false)).toBe(true);
    expect(isInternalTraffic()).toBe(false);
  });
});
