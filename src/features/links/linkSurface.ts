import type { CSSProperties } from "react";
import type { PublicLink } from "../../shared/api/links";
import type { LinkRadius } from "../../shared/api/linksPage";
import { contrastRatio, readableTextColor } from "../../shared/lib/color";
import { resolveLinkColor, resolveLinkTemplate, resolveLinkVariant } from "./linkPresentation";
import type { ResolvedLinkStyle } from "./templates/types";

/** Tudo que um card de link precisa para se desenhar, já resolvido a partir do link e do estilo da página. */
export type LinkSurface = {
  /** `own` indica que o link usa o modelo escolhido individualmente. */
  kind: "own" | ResolvedLinkStyle["appearance"];
  className: string;
  style: CSSProperties;
  iconClassName: string;
  iconStyle: CSSProperties;
  titleClassName: string;
  subtitleClassName: string;
  actionClassName: string;
};

const radii: Record<LinkRadius, number> = { none: 0, sm: 6, md: 12, lg: 20, full: 32 };

/** Cantos arredondados ao máximo ficam com 28 px em cartões altos para não virarem uma elipse. */
export function radiusValue(radius: LinkRadius, tall = false) {
  return tall ? Math.min(radii[radius], 28) : radii[radius];
}

function accessibleText(text: string | null, background: string) {
  if (text && contrastRatio(text, background) >= 4.5) return text;
  const preferred = readableTextColor(background);
  return contrastRatio(preferred, background) >= 4.5 ? preferred : "#000000";
}

function tintedIcon(color: string, background: string) {
  const plate = `#${[1, 3, 5].map(offset => {
    const tint = parseInt(color.slice(offset, offset + 2), 16);
    const base = parseInt(background.slice(offset, offset + 2), 16);
    return Math.round(base * 0.9 + tint * 0.1).toString(16).padStart(2, "0");
  }).join("")}`;
  return contrastRatio(color, plate) >= 3 ? color : undefined;
}

/**
 * Combina o estilo da página com as escolhas individuais do link.
 * O modelo próprio do link (variante diferente de "default") tem prioridade, a menos que a
 * paróquia peça para aplicar o estilo da página a todos.
 */
export function resolveLinkSurface(link: PublicLink, style: ResolvedLinkStyle, { tall = false }: { tall?: boolean } = {}): LinkSurface {
  const color = resolveLinkColor(link);
  const borderRadius = radiusValue(style.radius, tall);
  const variant = resolveLinkVariant(link.variant);

  if (!style.overrideLinks && variant !== "default") {
    const own = resolveLinkTemplate(link);
    const isFilled = variant === "filled";
    return {
      kind: "own",
      className: own.container,
      style: { ...own.containerStyle(color), ...(variant === "pill" ? { borderRadius: radiusValue("full", tall) } : {}) },
      iconClassName: own.iconShape,
      iconStyle: {
        backgroundColor: own.iconBg(color),
        color: isFilled ? own.iconColor(color) : tintedIcon(color, "#f0f0f0") ?? "var(--color-ink)",
      },
      titleClassName: own.title,
      subtitleClassName: own.subtitle,
      actionClassName: own.action,
    };
  }

  switch (style.appearance) {
    case "filled": {
      const filled = resolveLinkTemplate({ ...link, variant: "filled" }).containerStyle(color).backgroundColor as string;
      const background = style.background ?? filled;
      const text = accessibleText(style.text, background);
      const icon = style.icon && contrastRatio(style.icon, background) >= 3 ? style.icon : text;
      return {
        kind: "filled",
        className: "border border-transparent",
        style: { backgroundColor: background, color: text, borderRadius },
        iconClassName: "",
        iconStyle: { color: icon },
        titleClassName: "",
        subtitleClassName: "",
        actionClassName: "",
      };
    }
    case "outline": {
      const border = style.background ?? color;
      const text = style.text ? accessibleText(style.text, "#ffffff") : null;
      return {
        kind: "outline",
        className: "border-2 bg-white",
        style: { borderColor: border, borderRadius, ...(text ? { color: text } : {}) },
        iconClassName: "",
        iconStyle: { backgroundColor: `${border}14`, color: tintedIcon(style.icon ?? border, "#f7f7f7") ?? "var(--color-ink)", borderRadius: Math.min(borderRadius, 12) },
        titleClassName: text ? "" : "text-ink",
        subtitleClassName: text ? "" : "text-muted",
        actionClassName: text ? "" : "text-muted",
      };
    }
    case "minimal": {
      // O tema valida o canvas como fundo claro. Esta amostra também cobre o hover tonal.
      const text = style.text && contrastRatio(style.text, "#b3b3b3") >= 4.5 && contrastRatio(style.text, "#ffffff") >= 4.5 ? style.text : null;
      const icon = style.icon ?? text ?? color;
      return {
        kind: "minimal",
        className: "border-b border-line bg-transparent hover:bg-selection/40",
        style: text ? { color: text } : {},
        iconClassName: "",
        iconStyle: { color: contrastRatio(icon, "#b3b3b3") >= 3 && contrastRatio(icon, "#ffffff") >= 3 ? icon : "var(--color-ink)" },
        titleClassName: text ? "" : "text-ink",
        subtitleClassName: text ? "" : "text-muted",
        actionClassName: text ? "" : "text-muted",
      };
    }
    default: {
      const background = style.background;
      const text = background || style.text ? accessibleText(style.text, background ?? "#ffffff") : null;
      const icon = background
        ? (style.icon && contrastRatio(style.icon, background) >= 3 ? style.icon : text)
        : tintedIcon(style.icon ?? color, "#f7f7f7") ?? "var(--color-ink)";
      return {
        kind: "default",
        className: background ? "border border-transparent" : "border border-line bg-white",
        style: { borderRadius, ...(background ? { backgroundColor: background } : {}), ...(text ? { color: text } : {}) },
        iconClassName: "",
        iconStyle: {
          backgroundColor: background ? "transparent" : `${color}18`,
          color: icon ?? undefined,
          borderRadius: Math.min(borderRadius, 12),
        },
        titleClassName: text ? "" : "text-ink",
        subtitleClassName: text ? "" : "text-muted",
        actionClassName: text ? "" : "text-muted",
      };
    }
  }
}
