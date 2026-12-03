import { CoverImage } from "../../../shared/components/CoverImage";
import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { LocationLine } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import type { LinksTemplateProps } from "./types";

/** Institucional: banner fotográfico baixo, atalhos em barra única e links com ícone à esquerda. */
export function InstitutionalLayout({ tenantSlug, page, location, links, shortcuts, coverUrl, coverOpacity, preview }: LinksTemplateProps) {
  const { header, style } = page;
  return <div className="mx-auto w-full max-w-4xl px-4 pb-10 pt-4 @lg/links:px-6 @lg/links:pt-6">
    <header className="relative isolate flex min-h-44 flex-col justify-end overflow-hidden rounded-2xl bg-ink p-5 text-surface motion-safe:animate-parish-reveal @lg/links:min-h-52 @lg/links:p-8">
      {coverUrl ? <CoverImage src={coverUrl} imageOpacity={coverOpacity} fetchPriority={preview ? undefined : "high"} className="absolute inset-0 -z-20" imageClassName="object-[center_55%]" overlayClassName="bg-[linear-gradient(180deg,transparent_25%,var(--color-ink)_100%)]" /> : null}
      <p className="m-0 mb-1 text-[13px] font-bold uppercase tracking-[0.15em] text-accent">Canais oficiais</p>
      <h1 id="public-links-heading" className="m-0 max-w-[19ch] font-display text-[30px] font-medium leading-[1.08] tracking-tight text-balance [overflow-wrap:anywhere] @lg/links:text-[40px]">{header.title}</h1>
      {header.description ? <p className="m-0 mt-2 max-w-2xl text-base leading-6 text-surface [overflow-wrap:anywhere]">{header.description}</p> : null}
      {header.showLocation ? <LocationLine location={location} className="mt-2 text-white" /> : null}
    </header>
    <Shortcuts items={shortcuts} variant="segmented" className="mt-3" />
    <LinkList links={links} label="Links" className="mt-4 grid gap-2 @2xl/links:grid-cols-2 @2xl/links:gap-3">
      {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="row" preview={preview} />}
    </LinkList>
  </div>;
}
