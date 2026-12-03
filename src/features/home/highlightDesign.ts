import type { CSSProperties } from "react";
import type { BannerGradientDirection, BannerGradientStyle, BannerModel, BannerPalette, BannerTypography, BannerVisual } from "../../shared/api/banners";
import { contrastRatio } from "../../shared/lib/color";

type Colors = readonly [dark: string, primary: string, secondary: string, light: string];

export const highlightPalettes = {
  parish: { label: "Cores da paróquia", colors: ["var(--color-primary-hover)", "var(--color-primary)", "var(--color-accent)", "var(--color-selection)"] },
  green: { label: "Verde institucional", colors: ["#102F29", "#20584A", "#498473", "#DCE8DF"] },
  purple: { label: "Roxo litúrgico", colors: ["#291838", "#503568", "#82649A", "#E9DFF0"] },
  gold: { label: "Dourado sacro", colors: ["#47391F", "#9B7A42", "#C8AD73", "#F5ECDD"] },
  marian: { label: "Azul mariano", colors: ["#152B48", "#254E78", "#6995BD", "#E2EDF5"] },
  red: { label: "Vermelho solene", colors: ["#501C23", "#922D36", "#C05B57", "#F5E0DB"] },
  terracotta: { label: "Terracota", colors: ["#653426", "#AA5940", "#D09570", "#F4E5D7"] },
  neutral: { label: "Neutro editorial", colors: ["#292724", "#716B60", "#C6BDAA", "#F5F2EB"] },
  petrol: { label: "Azul petróleo", colors: ["#102F3C", "#195663", "#548F98", "#DFEBEB"] },
  "white-gold": { label: "Branco e dourado", colors: ["#3E3423", "#856B3F", "#D7BC7C", "#FFFDF6"] },
  rose: { label: "Rosa litúrgico", colors: ["#482537", "#864961", "#C7869F", "#F5E4EA"] },
  mono: { label: "Cinza monocromático", colors: ["#232426", "#525458", "#9A9C9E", "#F1F1F1"] },
} satisfies Record<Exclude<BannerPalette, "custom">, { label: string; colors: Colors }>;

export const highlightModels = {
  institutional: { label: "Institucional", use: "Festas e avisos paroquiais", palette: "parish", typography: "institutional", style: "institutional", direction: "up", align: "left", position: "bottom" },
  editorial: { label: "Editorial", use: "Solenidades e celebrações", palette: "marian", typography: "editorial", style: "soft", direction: "diagonal", align: "left", position: "center" },
  contemporary: { label: "Degradê contemporâneo", use: "Avisos e tempos litúrgicos", palette: "purple", typography: "contemporary", style: "duotone", direction: "diagonal", align: "left", position: "center" },
  minimal: { label: "Minimalista", use: "Convites e horários", palette: "white-gold", typography: "minimal", style: "mono", direction: "down", align: "center", position: "center" },
  cinematic: { label: "Cinematográfico", use: "Retiros e encontros", palette: "petrol", typography: "editorial", style: "cinematic", direction: "right", align: "left", position: "center" },
  campaign: { label: "Campanha", use: "Inscrições e mobilizações", palette: "terracotta", typography: "contemporary", style: "intense", direction: "diagonal", align: "left", position: "center" },
} as const satisfies Record<BannerModel, {
  label: string; use: string; palette: Exclude<BannerPalette, "custom">; typography: BannerTypography;
  style: BannerGradientStyle; direction: BannerGradientDirection;
  align: NonNullable<BannerVisual["align"]>; position: NonNullable<BannerVisual["position"]>;
}>;

const directions = {
  up: "to top", down: "to bottom", right: "to right", left: "to left", diagonal: "135deg", radial: "ellipse at 24% 38%",
} satisfies Record<BannerGradientDirection, string>;

const gradients = {
  soft: { opacity: 35, intensity: 30, transition: 70 },
  institutional: { opacity: 35, intensity: 56, transition: 66 },
  intense: { opacity: 55, intensity: 85, transition: 58 },
  cinematic: { opacity: 30, intensity: 74, transition: 50 },
  mono: { opacity: 30, intensity: 52, transition: 68 },
  duotone: { opacity: 42, intensity: 72, transition: 55 },
  transparent: { opacity: 14, intensity: 50, transition: 84 },
} satisfies Record<BannerGradientStyle, Record<"opacity" | "intensity" | "transition", number>>;

export function supportedHighlightVisual(visual?: BannerVisual | null) {
  return visual?.version === 1 && Object.hasOwn(highlightModels, visual.model) ? visual : undefined;
}

export function highlightDefaults(visual: BannerVisual) {
  const preset = highlightModels[visual.model];
  const style = visual.gradient?.style && Object.hasOwn(gradients, visual.gradient.style) ? visual.gradient.style : preset.style;
  const colorId = visual.palette && Object.hasOwn(highlightPalettes, visual.palette) ? visual.palette as keyof typeof highlightPalettes : preset.palette;
  return {
    ...preset,
    ...gradients[style],
    ...visual.gradient,
    style,
    colors: highlightPalettes[colorId].colors,
    palette: visual.palette === "custom" ? "custom" : colorId,
    typography: visual.typography ?? preset.typography,
    align: visual.align ?? preset.align,
    position: visual.position ?? preset.position,
  };
}

const hex = /^#[\da-f]{6}$/i;

function readableDark(color: string) {
  if (hex.test(color) && contrastRatio("#ffffff", color) >= 5.3) return color;
  return "color-mix(in srgb, " + color + " 41%, #000)";
}

export function highlightStyle(visual: BannerVisual, withPhoto: boolean): CSSProperties {
  const config = highlightDefaults(visual);
  const [dark, primary, secondary, light] = config.colors;
  const custom = config.palette === "custom" && visual.colors && hex.test(visual.colors.start) && hex.test(visual.colors.end) ? visual.colors : undefined;
  const paletteStart = custom?.start ?? primary;
  const paletteEnd = custom?.end ?? (config.style === "duotone" ? secondary : dark);
  const paper = visual.model === "editorial" || visual.model === "minimal";
  const paperTint = "color-mix(in srgb, " + (custom?.start ?? light) + " 20%, #fff)";
  const adjustedEnd = config.style === "mono" ? "color-mix(in srgb, " + paletteStart + " " + (100 - config.intensity * 0.45) + "%, #000)" : paletteEnd;
  const start = paper ? paperTint : readableDark(paletteStart);
  const end = paper ? "color-mix(in srgb, " + (custom?.end ?? light) + " " + (12 + config.intensity * 0.4) + "%, #fff)" : readableDark(adjustedEnd);
  const mix = "color-mix(in srgb, " + start + ", " + end + " " + config.intensity + "%)";
  const direction = directions[config.direction] ?? directions.diagonal;
  const gradient = (from: string, mid: string, to: string) => (config.direction === "radial" ? "radial" : "linear")
    + "-gradient(" + direction + " in srgb, " + from + ", " + mid + " " + config.transition + "%, " + to + ")";
  const photoTint = (color: string, opacity: number) => "color-mix(in srgb, " + color + " " + opacity + "%, transparent)";
  return {
    "--highlight-background": visual.model === "minimal" && config.style === "mono" ? start : gradient(start, mix, end),
    "--highlight-ink": paper ? readableDark(custom?.start ?? dark) : "#fff",
    "--highlight-photo-wash": withPhoto ? gradient(photoTint(paletteStart, config.opacity), photoTint(paletteEnd, config.opacity * 0.5), photoTint(paletteEnd, 0)) : "none",
    "--highlight-protection": "color-mix(in srgb, color-mix(in srgb, " + mix + " 72%, #000) 83%, transparent)",
    "--highlight-accent": custom?.end ?? secondary,
    "--highlight-action": "color-mix(in srgb, " + (custom?.end ?? light) + " 24%, #fff)",
    "--highlight-action-ink": readableDark(custom?.start ?? dark),
    "--highlight-crop": (visual.image?.x ?? 50) + "% " + (visual.image?.y ?? 50) + "%",
    "--highlight-fit": visual.image?.fit === "contain" ? "contain" : "cover",
    "--highlight-align": config.align,
    "--highlight-position": config.position === "top" ? "start" : config.position === "center" ? "center" : "end",
    "--highlight-transition": (1.25 + config.transition * 0.035) + "rem",
  } as CSSProperties;
}
