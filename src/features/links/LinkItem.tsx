import { ArrowRight, ArrowUpRight, ImageOff, LoaderCircle, type LucideIcon } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { PublicLink } from "../../shared/api/links";
import { safeImageUrl } from "../../shared/api/linksPage";
import { trackPublicLinkClick } from "./linkAnalytics";
import { getLinkDestination, normalizeLinkUrl, resolveLinkIcon } from "./linkPresentation";
import { resolveLinkSurface, type LinkSurface } from "./linkSurface";
import type { ResolvedLinkStyle } from "./templates/types";

/** Composições de card que os modelos combinam. Cada uma define o miolo; o estilo vem de `linkSurface`. */
export type LinkShape = "row" | "center" | "editorial" | "tile" | "promo";

type ImageStatusHandler = (status: "loaded" | "unavailable") => void;

type Context = {
  link: PublicLink;
  surface: LinkSurface;
  Icon: LucideIcon;
  showIcon: boolean;
  description: string;
  domain: string;
  detailsId?: string;
  centered: boolean;
  wide: boolean;
  action: ReactNode;
  onImageStatus?: ImageStatusHandler;
};

type ShapeSpec = { tall: boolean; box: (context: Context) => string; render: (context: Context) => ReactNode };

const textWrap = "[overflow-wrap:anywhere]";

const rowBox = "grid min-h-16 items-center gap-[10px] py-2";
const rowColumns = "grid-cols-[32px_minmax(0,1fr)_20px]";
const textColumns = "grid-cols-[minmax(0,1fr)_20px]";
const rowTitle = "text-base font-bold leading-[1.375]";

function Lines({ context, titleClass = rowTitle }: { context: Context; titleClass?: string }) {
  const { link, surface, description, domain, detailsId } = context;
  return <span className="block min-w-0">
    <strong className={`block ${textWrap} ${titleClass} ${surface.titleClassName}`}>{link.title}</strong>
    {detailsId ? <span id={detailsId} className={`mt-0.5 grid gap-0.5 text-sm leading-[1.375] ${surface.subtitleClassName}`}>
      {description ? <span className={textWrap}>{description}</span> : null}
      {description && domain ? " " : null}
      {domain ? <span className={textWrap}>{domain}</span> : null}
    </span> : null}
  </span>;
}

function LinkAction({ context }: { context: Context }) {
  return <span className={`grid size-[20px] shrink-0 place-items-center motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 ${context.surface.actionClassName}`}>{context.action}</span>;
}

function IconTile({ context, size, glyph, className = "" }: { context: Context; size: string; glyph: number; className?: string }) {
  const { Icon, surface } = context;
  return <span className={`grid shrink-0 place-items-center ${size} ${surface.iconClassName} ${className}`} style={surface.iconStyle}><Icon aria-hidden="true" size={glyph} /></span>;
}

function PromoImage({ url, onStatus }: { url: string; onStatus?: ImageStatusHandler }) {
  const [failed, setFailed] = useState(false);
  return <span className="relative grid aspect-[16/7] place-items-center bg-selection">
    {failed ? <ImageOff aria-hidden="true" className="text-muted" size={24} /> : <img
      src={url}
      alt=""
      loading={onStatus ? "eager" : "lazy"}
      onLoad={onStatus ? () => onStatus("loaded") : undefined}
      onError={() => { setFailed(true); onStatus?.("unavailable"); }}
      className="absolute inset-0 block h-full w-full object-cover"
    />}
  </span>;
}

function renderRow(context: Context, titleClass?: string) {
  return <>
    {context.showIcon ? <IconTile context={context} size="size-[32px]" glyph={20} /> : null}
    <span className={context.centered ? "text-center" : undefined}><Lines context={context} titleClass={titleClass} /></span>
    <LinkAction context={context} />
  </>;
}

const shapes: Record<LinkShape, ShapeSpec> = {
  row: {
    tall: false,
    box: ({ showIcon }) => `${rowBox} px-[16px] ${showIcon ? rowColumns : textColumns}`,
    render: (context) => renderRow(context),
  },
  center: {
    tall: false,
    // Espelha a coluna do ícone para manter o rótulo no centro do botão.
    box: ({ showIcon }) => `${rowBox} px-[16px] text-center ${showIcon ? "grid-cols-[32px_minmax(0,1fr)_32px]" : "grid-cols-[20px_minmax(0,1fr)_20px]"}`,
    render: (context) => <>
      {context.showIcon ? <IconTile context={context} size="size-[32px]" glyph={20} /> : null}
      <span className="col-start-2 min-w-0"><Lines context={context} /></span>
      <span className="justify-self-end"><LinkAction context={context} /></span>
    </>,
  },
  editorial: {
    tall: false,
    box: ({ showIcon }) => `${rowBox} px-[8px] ${showIcon ? rowColumns : textColumns}`,
    render: (context) => renderRow(context, "font-display text-base font-medium leading-[1.375]"),
  },
  // Mosaico: cartão de grade com ícone em destaque; `wide` ocupa a largura toda.
  tile: {
    tall: true,
    box: ({ wide }) => wide ? "flex min-h-24 items-center gap-4 p-4" : "flex min-h-28 flex-col gap-3 p-3.5",
    render: (context) => context.wide ? <>
      <IconTile context={context} size="size-[56px]" glyph={28} />
      <span className="min-w-0 flex-1"><Lines context={context} titleClass="text-lg font-bold leading-6" /></span>
      <LinkAction context={context} />
    </> : <>
      <span className="flex items-start justify-between gap-2">
        <IconTile context={context} size="size-[44px]" glyph={24} />
        <LinkAction context={context} />
      </span>
      <Lines context={context} />
    </>,
  },
  // Destaque: cartão promocional com imagem opcional.
  promo: {
    tall: true,
    box: () => "block overflow-hidden",
    render: (context) => {
      const image = safeImageUrl(context.link.imageUrl);
      return <>
        {image ? <PromoImage key={image} url={image} onStatus={context.onImageStatus} /> : null}
        <span className={`grid min-h-20 items-center gap-[10px] p-4 ${!image && context.showIcon ? rowColumns : textColumns}`}>
          {!image && context.showIcon ? <IconTile context={context} size="size-[32px]" glyph={20} /> : null}
          <Lines context={context} titleClass="font-display text-xl font-medium leading-tight" />
          <LinkAction context={context} />
        </span>
      </>;
    },
  },
};

type Props = {
  link: PublicLink;
  tenantSlug: string;
  style: ResolvedLinkStyle;
  shape: LinkShape;
  preview?: boolean;
  onPreviewImageStatus?: ImageStatusHandler;
  /** Mosaico e Destaque: ocupa a largura toda da grade. */
  wide?: boolean;
};

export function LinkItem({ link, tenantSlug, style, shape, preview = false, wide = false, onPreviewImageStatus }: Props) {
  const [opening, setOpening] = useState(false);
  const id = useId();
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
  const domain = namedPlatform ? "" : destination;
  const detailsId = description || domain ? id : undefined;
  const ActionIcon = isContact ? ArrowRight : ArrowUpRight;
  const spec = shapes[shape];
  const surface = resolveLinkSurface(link, style, { tall: spec.tall });
  const context: Context = {
    link,
    surface,
    Icon: resolveLinkIcon(link),
    showIcon: style.showIcons,
    description,
    domain,
    detailsId,
    centered: style.align === "center",
    wide,
    onImageStatus: preview ? onPreviewImageStatus : undefined,
    action: opening
      ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={16} />
      : <ActionIcon aria-hidden="true" size={18} />,
  };

  return <a
    href={href}
    target={isContact ? undefined : "_blank"}
    rel={isContact ? undefined : "noopener noreferrer"}
    aria-label={`${link.title}${isContact ? "" : " (abre em nova aba)"}`}
    aria-describedby={detailsId}
    onClick={(event) => {
      if (preview) { event.preventDefault(); return; }
      setOpening(true);
      trackPublicLinkClick(tenantSlug, link.id);
    }}
    style={surface.style}
    className={`group h-full w-full transition-[filter] duration-150 hover:brightness-95 active:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${spec.box(context)} ${surface.className}`}
  >
    {spec.render(context)}
  </a>;
}
