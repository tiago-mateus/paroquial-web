import { ArrowUpRight } from "lucide-react";
import { isBannerArtwork } from "../../shared/api/bannerArtwork";
import { useState } from "react";
import type { PublicHomeBanner } from "../../shared/api/banners";
import { highlightDefaults, highlightStyle, supportedHighlightVisual } from "./highlightDesign";
import "./highlight-design.css";
import { resolveHighlightBackground } from "./highlightBackground";

/** Shared composition keeps the editor, gallery and published highlight in sync. */
export function HighlightContent({ banner, variant = "public" }: { banner: PublicHomeBanner; variant?: "public" | "gallery" | "compact" }) {
  const compact = variant === "compact";
  const href = banner.link?.trim();
  const image = banner.bgImg?.trim();
  const { background, text, shade } = resolveHighlightBackground(banner.bgColor);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const showImage = Boolean(image && image !== failedImage);

  const visual = supportedHighlightVisual(banner.visual);
  if (isBannerArtwork(image)) {
    const showTitle = !showImage || visual?.artwork?.showTitle !== false;
    const showMessage = Boolean(banner.mensagem) && (!showImage || visual?.artwork?.showMessage !== false);
    const showLink = Boolean(href) && variant !== "gallery";
    const hasVisibleCaption = showTitle || showMessage || showLink;
    return <div className="flex min-w-0 flex-1 flex-col bg-selection text-ink">
      {showImage ? <img key={image} src={image} alt="" decoding="async" onError={() => setFailedImage(image ?? null)}
        className="block max-h-[min(65svh,32rem)] w-full object-contain" /> : null}
      <div className={hasVisibleCaption ? "min-w-0 p-4 [overflow-wrap:anywhere]" : "sr-only"}>
        <h3 className={showTitle ? "m-0 font-display text-xl font-semibold leading-tight" : "sr-only"}>{banner.titulo}</h3>
        {banner.mensagem ? <p className={showMessage ? `mb-0 whitespace-pre-line text-sm leading-5 text-muted ${showTitle ? "mt-1" : "mt-0"}` : "sr-only"}>{banner.mensagem}</p> : null}
        {showLink ? <a href={href} target="_blank" rel="noopener noreferrer"
          aria-label={`Saiba mais sobre ${banner.titulo} (abre em nova aba)`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus">
          Saiba mais<ArrowUpRight size={15} aria-hidden="true" />
        </a> : null}
      </div>
    </div>;
  }

  if (visual) {
    const { typography, align, position } = highlightDefaults(visual);
    return <div className="highlight-design flex min-w-0 flex-1 flex-col">
      <div className="highlight-design__layout" data-banner-model={visual.model} data-photo={showImage} data-compact={compact}
        data-typography={typography} data-align={align} data-position={position} style={highlightStyle(visual, showImage)}>
        {showImage ? <div className="highlight-design__media" aria-hidden="true">
          <img key={image} src={image} alt="" decoding="async" onError={() => setFailedImage(image ?? null)} />
        </div> : null}
        <div className="highlight-design__copy"><div className="flex min-w-0 flex-col">
          <h3 className="highlight-design__title">{banner.titulo}</h3>
          {banner.mensagem ? <p className="highlight-design__message">{banner.mensagem}</p> : null}
          {href && variant !== "gallery" ? <a href={href} target="_blank" rel="noopener noreferrer"
            aria-label={`Saiba mais sobre ${banner.titulo} (abre em nova aba)`} className="highlight-design__action">
            Saiba mais<ArrowUpRight size={15} className="shrink-0" aria-hidden="true" />
          </a> : null}
        </div></div>
      </div>
    </div>;
  }

  const layout = compact ? (showImage ? "min-h-48 justify-end @min-[32rem]:min-h-56" : "min-h-36 justify-center") : (showImage ? "justify-end" : "justify-start pt-5");
  return <div className="@container flex min-w-0 flex-1 flex-col"><div className={`relative isolate flex min-w-0 flex-1 flex-col overflow-hidden bg-primary ${layout} ${image && !compact ? "aspect-[16/10] min-h-min" : ""}`} style={{ background, color: text }}>
    {showImage ? <img key={image} src={image} alt="" onError={() => setFailedImage(image ?? null)} className="absolute inset-0 h-full w-full object-cover" /> : null}
    <div className={`relative isolate min-w-0 p-4 ${showImage ? "mt-auto" : ""}`}>
      {showImage || shade ? <span aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-14 bottom-0 -z-10 [mask-image:linear-gradient(to_bottom,transparent,#000_3.5rem)]"
        style={showImage ? { background } : undefined}>
        {shade ? <span className="absolute inset-0 bg-black/60" /> : null}
      </span> : null}
      <h3 className={`m-0 break-words font-display font-medium leading-tight ${compact ? "text-2xl" : "text-[28px]"}`}>{banner.titulo}</h3>
      {banner.mensagem ? <p className={`mb-0 mt-2 break-words whitespace-pre-line ${compact ? "text-sm leading-5" : "text-base leading-6"}`}>{banner.mensagem}</p> : null}
      {href && variant !== "gallery" ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Saiba mais sobre ${banner.titulo} (abre em nova aba)`} className={`${compact ? "mt-0" : "mt-2"} inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg text-sm font-bold text-inherit hover:underline focus-visible:outline-2 focus-visible:outline-current`}>Saiba mais<ArrowUpRight size={15} aria-hidden="true" /></a> : null}
    </div>
  </div></div>;
}
