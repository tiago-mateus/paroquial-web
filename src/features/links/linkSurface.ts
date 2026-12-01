import type { CSSProperties } from "react";
import type { PublicLink } from "../../shared/api/links";
import type { LinkRadius } from "../../shared/api/linksPage";
import { readableTextColor } from "../../shared/lib/color";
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

const radii: Record<LinkRadius, number> = { none: 0, sm: 6, md: 12, lg: 20, full: 9999 };

/** Cantos arredondados ao máximo ficam com 28 px em cartões altos para não virarem uma elipse. */
export function radiusValue(radius: LinkRadius, tall = false) {
  return tall ? Math.min(radii[radius], 28) : radii[radius];
}

const lightIconBackground = "rgba(255,255,255,0.22)";
const darkIconBackground = "rgba(0,0,0,0.1)";

/**
 * Combina o estilo da página com as escolhas individuais do link.
 * O modelo próprio do link (variante diferente de "default") tem prioridade, a menos que a
 * paróquia peça para aplicar o estilo da página a todos.
 */
export function resolveLinkSurface(link: PublicLink, style: ResolvedLinkStyle, { tall = false }: { tall?: boolean } = {}): LinkSurface {
  const color = resolveLinkColor(link);
  const borderRadius = radiusValue(style.radius, tall);

  if (!style.overrideLinks && resolveLinkVariant(link.variant) !== "default") {
    const own = resolveLinkTemplate(link);
    return {
      kind: "own",
      className: own.container,
      style: own.containerStyle(color),
      iconClassName: own.iconShape,
      iconStyle: { backgroundColor: own.iconBg(color), color: own.iconColor(color) },
      titleClassName: own.title,
      subtitleClassName: own.subtitle,
      actionClassName: own.action,
    };
  }

  switch (style.appearance) {
    case "filled": {
      const filled = resolveLinkTemplate({ ...link, variant: "filled" }).containerStyle(color).backgroundColor as string;
      const background = style.background ?? filled;
      const text = style.text ?? readableTextColor(background);
      return {
        kind: "filled",
        className: "border border-transparent",
        style: { backgroundColor: background, color: text, borderRadius },
        iconClassName: "",
        iconStyle: { backgroundColor: text === "#ffffff" ? lightIconBackground : darkIconBackground, color: style.icon ?? text, borderRadius: Math.min(borderRadius, 12) },
        titleClassName: "",
        subtitleClassName: "opacity-90",
        actionClassName: "opacity-90",
      };
    }
    case "outline": {
      const border = style.background ?? color;
      return {
        kind: "outline",
        className: "border-2 bg-white",
        style: { borderColor: border, borderRadius, ...(style.text ? { color: style.text } : {}) },
        iconClassName: "",
        iconStyle: { backgroundColor: `${border}14`, color: style.icon ?? border, borderRadius: Math.min(borderRadius, 12) },
        titleClassName: style.text ? "" : "text-ink",
        subtitleClassName: style.text ? "opacity-90" : "text-muted",
        actionClassName: style.text ? "opacity-90" : "text-muted",
      };
    }
    case "minimal":
      return {
        kind: "minimal",
        className: "border-b border-line bg-transparent hover:bg-selection/40",
        style: style.text ? { color: style.text } : {},
        iconClassName: "",
        iconStyle: { backgroundColor: "transparent", color: style.icon ?? (style.text ?? color) },
        titleClassName: style.text ? "" : "text-ink",
        subtitleClassName: style.text ? "opacity-90" : "text-muted",
        actionClassName: style.text ? "opacity-90" : "text-muted",
      };
    default: {
      const background = style.background;
      const text = style.text ?? (background ? readableTextColor(background) : null);
      return {
        kind: "default",
        className: background ? "border border-transparent" : "border border-line bg-white",
        style: { borderRadius, ...(background ? { backgroundColor: background } : {}), ...(text ? { color: text } : {}) },
        iconClassName: "",
        iconStyle: {
          backgroundColor: background ? (text === "#ffffff" ? lightIconBackground : darkIconBackground) : `${color}18`,
          color: style.icon ?? (background ? (text ?? undefined) : color),
          borderRadius: Math.min(borderRadius, 12),
        },
        titleClassName: text ? "" : "text-ink",
        subtitleClassName: text ? "opacity-90" : "text-muted",
        actionClassName: text ? "opacity-90" : "text-muted",
      };
    }
  }
}
