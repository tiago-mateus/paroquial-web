import { CoverImage } from "../../../shared/components/CoverImage";
import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { LocationLine } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import type { LinksTemplateProps } from "./types";

/** Institucional: fotografia e identificação em áreas próprias, com canais logo abaixo. */
export function InstitutionalLayout({ tenantSlug, page, location, links, shortcuts, coverUrl, coverOpacity, preview }: LinksTemplateProps) {
  const { header, style } = page;
  return <div className="mx-auto w-full max-w-4xl px-4 pb-10 pt-4 @lg/links:px-6 @lg/links:pt-6">
    <header className={`grid overflow-hidden rounded-2xl bg-ink text-white ${coverUrl ? "@[20rem]/links:grid-cols-[minmax(0,1fr)_minmax(96px,29%)] @2xl/links:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}>
      {coverUrl ? <CoverImage
        src={coverUrl}
        imageOpacity={coverOpacity}
        fetchPriority={preview ? undefined : "high"}
        className="relative h-[72px] bg-ink @[20rem]/links:order-last @[20rem]/links:h-full @[20rem]/links:min-h-40 @2xl/links:min-h-48"
        imageClassName="absolute inset-0 object-[57%_60%]"
        overlayClassName="bg-[linear-gradient(to_top,var(--color-ink),transparent_60%)] @[20rem]/links:bg-[linear-gradient(to_right,var(--color-ink),transparent_50%)]"
      /> : null}
      <div className="min-w-0 self-center px-4 py-3.5 @2xl/links:p-7">
        <h1 id="public-links-heading" className="m-0 max-w-[23ch] font-display text-3xl font-medium leading-[1.08] tracking-tight text-balance [overflow-wrap:anywhere] @2xl/links:text-[2.5rem]">{header.title}</h1>
        {header.showLocation ? <LocationLine location={location} className="mt-2 text-white" /> : null}
        {header.description ? <p className="m-0 mt-2 max-w-md text-sm leading-5 text-white [overflow-wrap:anywhere]">{header.description}</p> : null}
      </div>
    </header>
    <LinkList links={links} label="Links" className="mt-4 grid gap-2.5 @2xl/links:grid-cols-2 @2xl/links:gap-3">
      {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="row" preview={preview} />}
    </LinkList>
    <Shortcuts items={shortcuts} align="start" variant="segmented" className="mt-6" />
  </div>;
}
