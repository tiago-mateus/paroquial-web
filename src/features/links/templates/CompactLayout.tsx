import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { LocationLine, ProfileAvatar } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import type { LinksTemplateProps } from "./types";

/** Compacto: identificação em uma linha e links de 44 px para caber o máximo sem rolar. */
export function CompactLayout({ tenantSlug, page, location, links, shortcuts, preview }: LinksTemplateProps) {
  const { header, style } = page;
  return <div className="mx-auto w-full max-w-md px-4 pb-8 pt-4">
    <header className="flex items-center gap-3">
      <ProfileAvatar url={header.avatarUrl} size={44} />
      <div className="min-w-0 flex-1">
        <h1 id="public-links-heading" className="m-0 line-clamp-2 font-display text-xl font-medium leading-6 tracking-tight [overflow-wrap:anywhere]">{header.title}</h1>
        {header.showLocation ? <LocationLine location={location} className="text-xs leading-4 text-muted" /> : null}
      </div>
    </header>
    {header.description ? <p className="m-0 mt-2 line-clamp-2 text-sm leading-5 text-muted [overflow-wrap:anywhere]">{header.description}</p> : null}
    <Shortcuts items={shortcuts} variant="chips" className="mt-3" />
    <LinkList links={links} label="Links" className="mt-3 grid gap-2">
      {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="dense" preview={preview} />}
    </LinkList>
  </div>;
}
