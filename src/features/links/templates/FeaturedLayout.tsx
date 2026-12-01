import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { LocationLine, ProfileAvatar } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import type { LinksTemplateProps } from "./types";

/** Destaque: cabeçalho enxuto, cartões promocionais no topo e os demais links em lista. */
export function FeaturedLayout({ tenantSlug, page, location, links, shortcuts, preview }: LinksTemplateProps) {
  const { header, style } = page;
  const highlighted = links.filter((link) => link.featured);
  const regular = links.filter((link) => !link.featured);
  return <div className="mx-auto w-full max-w-md px-4 pb-10 pt-5">
    <header className="flex items-center gap-3">
      <ProfileAvatar url={header.avatarUrl} size={52} />
      <div className="min-w-0 flex-1">
        <h1 id="public-links-heading" className="m-0 font-display text-2xl font-medium leading-7 tracking-tight [overflow-wrap:anywhere]">{header.title}</h1>
        {header.showLocation ? <LocationLine location={location} className="text-[13px] text-muted" /> : null}
      </div>
    </header>
    {header.description ? <p className="m-0 mt-2 text-sm leading-5 text-muted [overflow-wrap:anywhere]">{header.description}</p> : null}
    <Shortcuts items={shortcuts} variant="pills" align="start" className="mt-4" />
    <LinkList links={highlighted} label="Em destaque" empty={false} className="mt-5 grid gap-3">
      {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="promo" preview={preview} />}
    </LinkList>
    <LinkList links={regular} label={highlighted.length ? "Outros links" : "Links"} empty={!highlighted.length} className="mt-4 grid gap-2.5">
      {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="row" preview={preview} />}
    </LinkList>
  </div>;
}
