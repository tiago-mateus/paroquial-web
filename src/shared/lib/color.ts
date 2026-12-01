const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(value?: string | null): value is string {
  return typeof value === "string" && HEX.test(value.trim());
}

function channels(hex: string) {
  return [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

export function relativeLuminance(hex: string) {
  return channels(hex).reduce((total, channel, index) => {
    const value = channel / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return total + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
}

/** WCAG 2.x contrast ratio between two #rrggbb colors (1 to 21). */
export function contrastRatio(first: string, second: string) {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const DARK_TEXT = "#10231d";
const LIGHT_TEXT = "#ffffff";

/** The text color (white or deep green) that reads better on the given background. */
export function readableTextColor(background: string) {
  return contrastRatio(background, LIGHT_TEXT) >= contrastRatio(background, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT;
}
