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
  const hasHighlights = highlighted.length > 0;
  const split = highlighted.length === 1 && regular.length > 0;
  const wide = split || highlighted.length > 1;
  return <div className={`mx-auto w-full px-4 pb-10 pt-5 ${wide ? "max-w-4xl @2xl/links:px-6 @2xl/links:pt-8" : hasHighlights ? "max-w-xl" : "max-w-md"}`}>
    <header className="flex items-center gap-3">
      <ProfileAvatar url={header.avatarUrl} size={52} />
      <div className="min-w-0 flex-1">
        <h1 id="public-links-heading" className="m-0 font-display text-2xl font-medium leading-7 tracking-tight [overflow-wrap:anywhere]">{header.title}</h1>
        {header.showLocation ? <LocationLine location={location} className="text-muted" /> : null}
      </div>
    </header>
    {header.description ? <p className="m-0 mt-2 max-w-lg text-sm leading-5 text-muted [overflow-wrap:anywhere]">{header.description}</p> : null}
    <div className={`mt-5 grid gap-5 ${split ? "@2xl/links:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] @2xl/links:gap-6" : ""}`}>
      {hasHighlights ? <section aria-labelledby="featured-links-heading" className="min-w-0">
        <h2 id="featured-links-heading" className="sr-only m-0 mb-2 font-display text-xl leading-6 @2xl/links:not-sr-only">Em destaque</h2>
        <LinkList links={highlighted} label="Em destaque" className={`grid gap-3 ${highlighted.length > 1 ? "@2xl/links:grid-cols-2" : ""}`}>
          {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="promo" preview={preview} />}
        </LinkList>
      </section> : null}
      {!hasHighlights || regular.length > 0 ? <div className="min-w-0">
        {hasHighlights ? <h2 className="m-0 mb-2 font-display text-xl leading-6">Outros canais</h2> : null}
        <LinkList links={regular} label={hasHighlights ? "Outros links" : "Links"} className={`grid gap-2.5 ${highlighted.length > 1 ? "@2xl/links:grid-cols-2" : ""}`}>
          {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="row" preview={preview} />}
        </LinkList>
      </div> : null}
    </div>
    <Shortcuts items={shortcuts} variant="pills" align="start" className="mt-6" />
  </div>;
}
