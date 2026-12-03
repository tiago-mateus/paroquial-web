import { contrastRatio } from "../../shared/lib/color";

export const DEFAULT_HIGHLIGHT_BACKGROUND = "linear-gradient(135deg, #f59e0b, #b45309)";

function expandHex(color: string) {
  const value = color.slice(1);
  return value.length <= 4 ? [...value].map((digit) => digit.repeat(2)).join("") : value;
}

export function resolveHighlightBackground(value?: string | null) {
  const background = value?.trim() || DEFAULT_HIGHLIGHT_BACKGROUND;
  const stops = (background.match(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b/gi) ?? []).map(expandHex);
  const colors = stops.map((stop) => `#${stop.slice(0, 6).toLowerCase()}`);
  const opaque = stops.length > 0 && stops.every((stop) => stop.length === 6 || stop.slice(6).toLowerCase() === "ff");
  const foreground = opaque
    ? ["#ffffff", "#10231d"].find((text) => colors.every((color) => contrastRatio(text, color) >= 4.8))
    : undefined;

  return {
    background,
    startColor: colors[0] ?? "#f59e0b",
    endColor: colors.at(-1) ?? "#b45309",
    text: foreground ?? "#ffffff",
    shade: !foreground,
  };
}
