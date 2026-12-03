import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { LocationLine, ProfileAvatar } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import type { LinksTemplateProps } from "./types";

/** Compacto: cabeçalho enxuto e intervalos menores entre links. */
export function CompactLayout({ tenantSlug, page, location, links, shortcuts, preview }: LinksTemplateProps) {
  const { header, style } = page;
  return <div className="mx-auto grid w-full max-w-md gap-4 px-4 pb-8 pt-4 @3xl/links:max-w-4xl @3xl/links:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] @3xl/links:gap-8 @3xl/links:px-6 @3xl/links:pt-8">
    <header className="min-w-0 @3xl/links:border-r @3xl/links:border-line @3xl/links:pr-5">
      <div className="flex items-center gap-3 @3xl/links:flex-col @3xl/links:items-start">
        <ProfileAvatar url={header.avatarUrl} size={44} />
        <div className="min-w-0 flex-1">
          <h1 id="public-links-heading" className="m-0 font-display text-xl font-medium leading-6 tracking-tight [overflow-wrap:anywhere] @3xl/links:text-2xl @3xl/links:leading-tight">{header.title}</h1>
          {header.showLocation ? <LocationLine location={location} className="text-xs leading-4 text-muted" /> : null}
        </div>
      </div>
      {header.description ? <p className="m-0 mt-2 text-sm leading-5 text-muted [overflow-wrap:anywhere]">{header.description}</p> : null}
    </header>
    <div className="min-w-0">
      <LinkList links={links} label="Links" className="grid gap-2">
        {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="row" preview={preview} />}
      </LinkList>
      <Shortcuts items={shortcuts} align="start" variant="chips" className="mt-6" />
    </div>
  </div>;
}
