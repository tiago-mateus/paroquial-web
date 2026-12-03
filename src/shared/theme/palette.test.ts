import { describe, expect, it } from "vitest";
import { contrast, defaultTheme, parseTheme, themePresets, themeTokens } from "./palette";

const customThemes = [
  { name: "oliva com destaque cinza", theme: { primary: "#45552C", accent: "#777777", canvas: "#F8F3E4" } },
  { name: "violeta com destaque escuro", theme: { primary: "#251739", accent: "#163152", canvas: "#E1E9E2" } },
];

describe("parish theme", () => {
  it.each([...themePresets, ...customThemes])("maintains legibility in $name", ({ theme }) => {
    expect(parseTheme(theme)).toEqual(theme);
    const tokens = themeTokens(theme);
    for (const [text, background] of [
      ["--color-ink", "--color-canvas"],
      ["--color-muted", "--color-surface"],
      ["--color-muted", "--color-canvas"],
      ["--color-accent-ink", "--color-accent"],
      ["--color-primary", "--color-selection"],
    ]) expect(contrast(tokens[text], tokens[background])).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", tokens["--color-primary"])).toBeGreaterThanOrEqual(4.5);
    for (const background of ["--color-canvas", "--color-surface", "--color-selection"]) {
      expect(contrast(tokens["--color-control-border"], tokens[background]), `control border on ${background}`).toBeGreaterThanOrEqual(3);
      expect(contrast(tokens["--color-focus"], tokens[background]), `focus on ${background}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("rejects colors that break the interface or fail contrast", () => {
    expect(parseTheme({ ...defaultTheme, primary: "url(https://example.org)" })).toBeNull();
    expect(parseTheme({ ...defaultTheme, primary: "#EEEEEE" })).toBeNull();
    expect(parseTheme({ ...defaultTheme, canvas: "#222222" })).toBeNull();
    expect(parseTheme({ ...defaultTheme, accent: "#777777" })).not.toBeNull();
  });

  it("normalizes hex colors and keeps the published theme shape strict", () => {
    expect(parseTheme({ ...defaultTheme, primary: " #17654d " })).toEqual(defaultTheme);
    expect(parseTheme({ ...defaultTheme, extra: true })).toBeNull();
    expect(parseTheme({ primary: defaultTheme.primary, accent: defaultTheme.accent })).toBeNull();
  });
});
