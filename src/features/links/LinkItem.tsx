import { ArrowUpRight, LoaderCircle, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { PublicLink } from "../../shared/api/links";
import { safeImageUrl } from "../../shared/api/linksPage";
import { trackPublicLinkClick } from "./linkAnalytics";
import { getLinkDestination, normalizeLinkUrl, resolveLinkIcon } from "./linkPresentation";
import { resolveLinkSurface, type LinkSurface } from "./linkSurface";
import type { ResolvedLinkStyle } from "./templates/types";

/** Composições de card que os modelos combinam. Cada uma define o miolo; o estilo vem de `linkSurface`. */
export type LinkShape = "row" | "center" | "editorial" | "dense" | "tile" | "promo";

type Context = {
  link: PublicLink;
  surface: LinkSurface;
  Icon: LucideIcon;
  showIcon: boolean;
  description: string;
  domain: string;
  centered: boolean;
  wide: boolean;
  action: ReactNode;
};

type ShapeSpec = { tall: boolean; box: (context: Context) => string; render: (context: Context) => ReactNode };

const textWrap = "[overflow-wrap:anywhere]";

function Lines({ context, titleClass, subtitleClass = "mt-0.5 text-[13px] leading-[18px]" }: { context: Context; titleClass: string; subtitleClass?: string }) {
  const { link, surface, description, domain } = context;
  return <span className="min-w-0">
    <strong className={`block ${textWrap} ${titleClass} ${surface.titleClassName}`}>{link.title}</strong>
    {description ? <small className={`block ${textWrap} ${subtitleClass} ${surface.subtitleClassName}`}>{description}</small> : null}
    {domain ? <small className={`block ${textWrap} ${subtitleClass} ${surface.subtitleClassName}`}>{domain}</small> : null}
  </span>;
}

function IconTile({ context, size, glyph, className = "" }: { context: Context; size: string; glyph: number; className?: string }) {
  const { Icon, surface } = context;
  return <span className={`grid shrink-0 place-items-center ${size} ${surface.iconClassName} ${className}`} style={surface.iconStyle}><Icon aria-hidden="true" size={glyph} /></span>;
}

function PromoImage({ link, Icon, surface }: { link: PublicLink; Icon: LucideIcon; surface: LinkSurface }) {
  const url = safeImageUrl(link.imageUrl);
  const [failed, setFailed] = useState(false);
  if (url && !failed) return <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} className="block aspect-[16/7] w-full object-cover" />;
  return <span aria-hidden="true" className="grid aspect-[16/6] w-full place-items-center" style={surface.iconStyle}><Icon size={32} /></span>;
}

const shapes: Record<LinkShape, ShapeSpec> = {
  // Institucional e Destaque: ícone à esquerda, texto, seta.
  row: {
    tall: false,
    box: ({ showIcon }) => `grid min-h-16 items-center gap-2.5 px-3.5 py-2.5 ${showIcon ? "grid-cols-[2rem_minmax(0,1fr)_1.25rem]" : "grid-cols-[minmax(0,1fr)_1.25rem]"}`,
    render: (context) => <>
      {context.showIcon ? <IconTile context={context} size="size-8" glyph={18} /> : null}
      <span className={context.centered ? "text-center" : ""}><Lines context={context} titleClass="text-base font-bold leading-6" /></span>
      <span className={`grid size-5 place-items-center ${context.surface.actionClassName}`}>{context.action}</span>
    </>,
  },
  // Clássico: botão centralizado, ícone opcional à esquerda.
  center: {
    tall: false,
    box: ({ showIcon }) => `relative flex min-h-14 flex-col items-center justify-center py-3 text-center ${showIcon ? "px-14" : "px-6"}`,
    render: (context) => <>
      {context.showIcon ? <span className="absolute left-4 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full" style={context.surface.iconStyle}><context.Icon aria-hidden="true" size={18} /></span> : null}
      <Lines context={context} titleClass="text-base font-bold leading-6" />
      <span className={`absolute right-4 top-1/2 grid size-5 -translate-y-1/2 place-items-center ${context.surface.actionClassName}`}>{context.action}</span>
    </>,
  },
  // Minimalista: linhas separadas por filetes, título editorial.
  editorial: {
    tall: false,
    box: () => "flex min-h-14 items-center gap-3 px-1 py-3.5",
    render: (context) => <>
      {context.showIcon ? <span className="grid size-6 shrink-0 place-items-center" style={context.surface.iconStyle}><context.Icon aria-hidden="true" size={16} /></span> : null}
      <span className={`min-w-0 flex-1 ${context.centered ? "text-center" : ""}`}><Lines context={context} titleClass="font-display text-lg font-medium leading-6" /></span>
      <span className={`grid size-5 shrink-0 place-items-center ${context.surface.actionClassName}`}>{context.action}</span>
    </>,
  },
  // Compacto: 44 px de altura, ícone pequeno, uma linha de título.
  dense: {
    tall: false,
    box: () => "flex min-h-11 items-center gap-2.5 px-3 py-1.5",
    render: (context) => <>
      {context.showIcon ? <IconTile context={context} size="size-7" glyph={16} /> : null}
      <span className="min-w-0 flex-1">
        <strong className={`block truncate text-sm font-bold leading-5 ${context.surface.titleClassName}`}>{context.link.title}</strong>
        {context.description ? <small className={`block truncate text-xs leading-4 ${context.surface.subtitleClassName}`}>{context.description}</small> : null}
      </span>
      {context.domain ? <small className={`max-w-[38%] truncate text-xs ${context.surface.subtitleClassName}`}>{context.domain}</small> : null}
      <span className={`grid size-4 shrink-0 place-items-center ${context.surface.actionClassName}`}>{context.action}</span>
    </>,
  },
  // Mosaico: cartão de grade com ícone em destaque; `wide` ocupa a largura toda.
  tile: {
    tall: true,
    box: ({ wide }) => wide ? "flex min-h-24 items-center gap-4 p-4" : "flex min-h-28 flex-col justify-between gap-3 p-3.5",
    render: (context) => context.wide ? <>
      <IconTile context={context} size="size-14" glyph={28} />
      <span className="min-w-0 flex-1"><Lines context={context} titleClass="text-lg font-bold leading-6" subtitleClass="mt-0.5 text-sm leading-5" /></span>
      <span className={`grid size-5 shrink-0 place-items-center ${context.surface.actionClassName}`}>{context.action}</span>
    </> : <>
      <span className="flex items-start justify-between gap-2">
        <IconTile context={context} size="size-11" glyph={24} />
        <span className={`grid size-5 place-items-center ${context.surface.actionClassName}`}>{context.action}</span>
      </span>
      <span className={`line-clamp-3 text-[15px] font-bold leading-5 ${textWrap} ${context.surface.titleClassName}`}>{context.link.title}</span>
    </>,
  },
  // Destaque: cartão promocional com imagem opcional.
  promo: {
    tall: true,
    box: () => "block overflow-hidden",
    render: (context) => <>
      <PromoImage link={context.link} Icon={context.Icon} surface={context.surface} />
      <span className="grid gap-1 p-4">
        <strong className={`block text-lg font-bold leading-6 ${textWrap} ${context.surface.titleClassName}`}>{context.link.title}</strong>
        {context.description ? <small className={`block text-sm leading-5 ${textWrap} ${context.surface.subtitleClassName}`}>{context.description}</small> : null}
        <span className={`mt-1 inline-flex items-center gap-1 text-sm font-bold ${context.surface.actionClassName}`}>Abrir<span className="grid size-4 place-items-center">{context.action}</span></span>
      </span>
    </>,
  },
};

type Props = {
  link: PublicLink;
  tenantSlug: string;
  style: ResolvedLinkStyle;
  shape: LinkShape;
  preview?: boolean;
  /** Mosaico e Destaque: ocupa a largura toda da grade. */
  wide?: boolean;
};

export function LinkItem({ link, tenantSlug, style, shape, preview = false, wide = false }: Props) {
  const [opening, setOpening] = useState(false);
  const href = normalizeLinkUrl(link.url);
  useEffect(() => {
    if (!opening) return;
    const timeout = window.setTimeout(() => setOpening(false), 900);
    return () => window.clearTimeout(timeout);
  }, [opening]);
  if (!href) return null;

  const isContact = /^(mailto:|tel:)/i.test(href);
  const description = style.showDescriptions ? link.description?.trim() ?? "" : "";
  const destination = style.showDomains ? getLinkDestination(link.url) ?? "" : "";
  const namedPlatform = [
    [/\bwhatsapp\b/i, /^(wa\.me|api\.whatsapp\.com)$/i],
    [/\binstagram\b/i, /^instagram\.com$/i],
    [/\byoutube\b/i, /^(youtube\.com|youtu\.be)$/i],
    [/\bfacebook\b/i, /^facebook\.com$/i],
  ].some(([name, host]) => name.test(link.title) && host.test(destination));
  const spec = shapes[shape];
  const surface = resolveLinkSurface(link, style, { tall: spec.tall });
  const context: Context = {
    link,
    surface,
    Icon: resolveLinkIcon(link),
    showIcon: style.showIcons,
    description,
    domain: namedPlatform ? "" : destination,
    centered: style.align === "center",
    wide,
    action: opening
      ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={16} />
      : <ArrowUpRight aria-hidden="true" size={shape === "dense" ? 16 : 18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />,
  };

  return <a
    href={href}
    target={isContact ? undefined : "_blank"}
    rel={isContact ? undefined : "noopener noreferrer"}
    aria-label={`${link.title}${isContact ? "" : " (abre em nova aba)"}`}
    onClick={(event) => {
      if (preview) { event.preventDefault(); return; }
      setOpening(true);
      trackPublicLinkClick(tenantSlug, link.id);
    }}
    style={surface.style}
    className={`group h-full w-full transition-colors duration-200 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus motion-reduce:transition-none ${spec.box(context)} ${surface.className}`}
  >
    {spec.render(context)}
  </a>;
}
