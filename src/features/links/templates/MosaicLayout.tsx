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
    <header className="flex flex-col items-center text-center">
      <ProfileAvatar url={header.avatarUrl} size={80} />
      <h1 id="public-links-heading" className="m-0 mt-3 font-display text-[28px] font-medium leading-[1.1] tracking-tight text-balance [overflow-wrap:anywhere]">{header.title}</h1>
      {header.showLocation ? <LocationLine location={location} className="mt-1.5 justify-center text-muted" /> : null}
      {header.description ? <p className="m-0 mt-2 max-w-sm text-sm leading-5 text-muted [overflow-wrap:anywhere]">{header.description}</p> : null}
    </header>
    <Shortcuts items={shortcuts} variant="tiles" className="mt-4" />
    <LinkList links={links} label="Links" className="mt-3 grid grid-cols-1 gap-3 @[21rem]/links:grid-cols-2" itemClassName={(_, index) => wide[index] ? "@[21rem]/links:col-span-2" : ""}>
      {(link, index) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="tile" wide={wide[index]} preview={preview} />}
    </LinkList>
  </div>;
}
