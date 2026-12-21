import { describe, expect, it } from "vitest";
import { adjustThemeColor, contrast, defaultTheme, normalizeHexDraft, parseTheme, themeContrastReport, themePresets, themeTokens } from "./palette";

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

  it("normalizes typed or pasted hex drafts without #", () => {
    expect(normalizeHexDraft("17654d")).toBe("#17654D");
    expect(normalizeHexDraft(" #264d78 ")).toBe("#264D78");
    expect(normalizeHexDraft("")).toBe("");
    expect(normalizeHexDraft("#")).toBe("#");
    expect(normalizeHexDraft("abc123def")).toBe("#ABC123");
  });

  it("reports contrast and auto-adjusts failing primary and canvas colors", () => {
    const lowPrimary = { ...defaultTheme, primary: "#99C9B8" };
    expect(themeContrastReport(lowPrimary).primary.ok).toBe(false);
    const fixedPrimary = adjustThemeColor(lowPrimary, "primary");
    expect(themeContrastReport(fixedPrimary).primary.ok).toBe(true);
    expect(parseTheme(fixedPrimary)).toEqual(fixedPrimary);

    const darkCanvas = { ...defaultTheme, canvas: "#7A7A7A" };
    expect(themeContrastReport(darkCanvas).canvas.ok).toBe(false);
    const fixedCanvas = adjustThemeColor(darkCanvas, "canvas");
    expect(themeContrastReport(fixedCanvas).canvas.ok).toBe(true);
    expect(parseTheme(fixedCanvas)).toEqual(fixedCanvas);
  });
});
