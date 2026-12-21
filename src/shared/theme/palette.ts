export type ParishTheme = { primary: string; accent: string; canvas: string };

export const defaultTheme: ParishTheme = { primary: "#17654D", accent: "#F1CA67", canvas: "#F7F7EF" };
export const themePresets = [
  { name: "Verde paroquial", theme: defaultTheme },
  { name: "Azul profundo", theme: { primary: "#264D78", accent: "#CADBEC", canvas: "#F2F5F9" } },
  { name: "Vinho litúrgico", theme: { primary: "#713749", accent: "#EBC8AD", canvas: "#FAF3F3" } },
  { name: "Terracota", theme: { primary: "#79472D", accent: "#EEC994", canvas: "#FBF4E9" } },
] as const;
export const themeFields = [
  { key: "primary", label: "Cor principal", description: "Botões, links e foco" },
  { key: "accent", label: "Cor de destaque", description: "Seleções e chamadas" },
  { key: "canvas", label: "Cor de fundo", description: "Fundo das páginas" },
] as const satisfies readonly { key: keyof ParishTheme; label: string; description: string }[];

function channels(hex: string) {
  return [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

function mix(from: string, to: string, ratio: number) {
  const target = channels(to);
  return "#" + channels(from).map((value, index) =>
    Math.round(value + (target[index] - value) * ratio).toString(16).padStart(2, "0"),
  ).join("");
}

export function contrast(a: string, b: string) {
  const luminance = (hex: string) => channels(hex).reduce((sum, value, index) => {
    const srgb = value / 255;
    const linear = srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  const values = [luminance(a), luminance(b)];
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
}

export function sameTheme(a: ParishTheme, b: ParishTheme) {
  return themeFields.every(({ key }) => a[key] === b[key]);
}

export function themeTokens(theme: ParishTheme): Record<string, string> {
  if (sameTheme(theme, defaultTheme)) return {
    "--color-primary": "#17654D", "--color-primary-hover": "#104B39", "--color-focus": "#17654D",
    "--color-accent": "#F1CA67", "--color-accent-ink": "#514019", "--color-canvas": "#F7F7EF",
    "--color-surface": "#FFFEF9", "--color-ink": "#163B31", "--color-muted": "#53685F",
    "--color-line": "#DBE3D9", "--color-control-border": "#718478", "--color-selection": "#E4EDDD",
  };
  const { primary, accent, canvas } = theme;
  const ink = mix(primary, "#101010", 0.65);
  return {
    "--color-primary": primary,
    "--color-primary-hover": mix(primary, "#000000", 0.22),
    "--color-focus": primary,
    "--color-accent": accent,
    "--color-accent-ink": contrast(accent, "#000000") >= contrast(accent, "#FFFFFF") ? "#000000" : "#FFFFFF",
    "--color-canvas": canvas,
    "--color-surface": mix(canvas, "#FFFFFF", 0.78),
    "--color-ink": ink,
    "--color-muted": mix(ink, canvas, 0.32),
    "--color-line": mix(canvas, ink, 0.13),
    "--color-control-border": mix(canvas, ink, 0.55),
    "--color-selection": mix(canvas, primary, 0.09),
  };
}

export function themeErrors(theme: ParishTheme): Partial<Record<keyof ParishTheme, string>> {
  const errors: Partial<Record<keyof ParishTheme, string>> = {};
  if (contrast(theme.primary, "#FFFFFF") < 4.5) errors.primary = "Escolha uma cor mais escura para manter os botões legíveis.";
  if (contrast(theme.canvas, "#242424") < 9) errors.canvas = "Escolha um fundo mais claro para manter os textos legíveis.";
  const selection = themeTokens(theme)["--color-selection"];
  if (!errors.canvas && !errors.primary && contrast(theme.primary, selection) < 4.5) {
    errors.primary = "Escureça a cor principal para manter o contraste nas seleções.";
  }
  return errors;
}

export function normalizeHexDraft(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, "").toUpperCase();
  if (!cleaned) return "";
  const body = cleaned.startsWith("#") ? cleaned.slice(1) : cleaned;
  const hex = body.replace(/[^0-9A-F]/g, "").slice(0, 6);
  return hex ? `#${hex}` : cleaned.startsWith("#") ? "#" : "";
}

export type ThemeContrastMetric = {
  ratio: number;
  min: number;
  ok: boolean;
  label: string;
};

export function themeContrastReport(theme: ParishTheme): Record<keyof ParishTheme, ThemeContrastMetric> {
  const tokens = themeTokens(theme);
  const primaryWhite = contrast(theme.primary, "#FFFFFF");
  const primarySelection = contrast(theme.primary, tokens["--color-selection"]);
  const primaryRatio = Math.min(primaryWhite, primarySelection);
  const accentRatio = contrast(theme.accent, tokens["--color-accent-ink"]);
  const canvasRatio = contrast(theme.canvas, "#242424");

  return {
    primary: {
      ratio: primaryRatio,
      min: 4.5,
      ok: primaryRatio >= 4.5,
      label: primaryWhite <= primarySelection ? "sobre texto branco" : "sobre seleção",
    },
    accent: {
      ratio: accentRatio,
      min: 4.5,
      ok: accentRatio >= 4.5,
      label: tokens["--color-accent-ink"] === "#FFFFFF" ? "com texto branco" : "com texto escuro",
    },
    canvas: {
      ratio: canvasRatio,
      min: 9,
      ok: canvasRatio >= 9,
      label: "com texto principal",
    },
  };
}

export function adjustThemeColor(theme: ParishTheme, key: keyof ParishTheme): ParishTheme {
  if (key === "primary") {
    let candidate = theme.primary.toUpperCase();
    for (let step = 1; step <= 24; step++) {
      const next: ParishTheme = { ...theme, primary: candidate };
      if (!themeErrors(next).primary) return next;
      candidate = mix(theme.primary, "#000000", step / 24).toUpperCase();
    }
    return { ...theme, primary: "#101010" };
  }
  if (key === "canvas") {
    let candidate = theme.canvas.toUpperCase();
    for (let step = 1; step <= 24; step++) {
      const next: ParishTheme = { ...theme, canvas: candidate };
      const errs = themeErrors(next);
      if (!errs.canvas && !errs.primary) return next;
      candidate = mix(theme.canvas, "#FFFFFF", step / 24).toUpperCase();
    }
    return { ...theme, canvas: "#FFFFFF" };
  }
  return theme;
}

export function parseTheme(input: unknown) {
  const theme = normalizeThemeColors(input);
  return theme && Object.keys(themeErrors(theme)).length === 0 ? theme : null;
}

export function normalizeThemeColors(input: unknown): ParishTheme | null {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length !== themeFields.length) return null;
  const colors = input as Record<string, unknown>;
  const normalized = (key: keyof ParishTheme) => {
    if (!Object.hasOwn(colors, key)) return null;
    const value = colors[key];
    const hex = typeof value === "string" ? value.trim() : "";
    return /^#[0-9a-f]{6}$/i.test(hex) ? hex.toUpperCase() : null;
  };
  const primary = normalized("primary");
  const accent = normalized("accent");
  const canvas = normalized("canvas");
  return primary && accent && canvas ? { primary, accent, canvas } : null;
}
