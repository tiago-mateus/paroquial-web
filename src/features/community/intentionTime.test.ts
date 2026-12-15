import { describe, expect, it } from "vitest";
import { intentionTimeLabel } from "./intentionTime";

describe("intentionTimeLabel", () => {
  const now = new Date("2026-12-15T18:00:00Z");

  it.each([
    ["2026-12-15T18:00:15Z", "Agora"],
    ["2026-12-15T17:59:00Z", "Há 1 minuto"],
    ["2026-12-15T17:55:00Z", "Há 5 minutos"],
    ["2026-12-15T16:00:00Z", "Há 2 horas"],
    ["2026-12-15T02:30:00Z", "Ontem"],
    ["2026-12-12T12:00:00Z", "Há 3 dias"],
    ["inválida", "Data indisponível"],
  ])("formata %s como %s", (value, expected) => expect(intentionTimeLabel(value, now)).toBe(expected));
});
