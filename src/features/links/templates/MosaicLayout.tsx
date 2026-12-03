import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { LocationLine, ProfileAvatar } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import { mosaicSpans } from "./mosaicSpans";
import type { LinksTemplateProps } from "./types";

/** Mosaico: grade de cartões de ícone grande, em duas colunas quando a largura permite. */
export function MosaicLayout({ tenantSlug, page, location, links, shortcuts, preview }: LinksTemplateProps) {
  const { header } = page;
  // Neste modelo o ícone é parte da composição.
  const style = { ...page.style, showIcons: true };
  const wide = mosaicSpans(links);
  return <div className="mx-auto w-full max-w-xl px-4 pb-10 pt-6">
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b border-line pb-4">
      <div className="min-w-0">
        <h1 id="public-links-heading" className="m-0 max-w-[22ch] font-display text-3xl font-medium leading-[1.1] tracking-tight [overflow-wrap:anywhere] @lg/links:text-4xl">{header.title}</h1>
        {header.showLocation ? <LocationLine location={location} className="mt-2 text-muted" /> : null}
        {header.description ? <p className="m-0 mt-2 max-w-sm text-sm leading-5 text-muted [overflow-wrap:anywhere]">{header.description}</p> : null}
      </div>
      <ProfileAvatar url={header.avatarUrl} size={64} rounded="rounded-2xl" />
    </header>
    <LinkList links={links} label="Links" className="mt-4 grid grid-cols-1 gap-3 @[21rem]/links:grid-cols-2" itemClassName={(_, index) => wide[index] ? "@[21rem]/links:col-span-2" : ""}>
      {(link, index) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="tile" wide={wide[index]} preview={preview} />}
    </LinkList>
    <Shortcuts items={shortcuts} align="start" variant="tiles" className="mt-6" />
  </div>;
}
