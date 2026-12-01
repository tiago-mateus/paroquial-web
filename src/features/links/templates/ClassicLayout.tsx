import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { LocationLine, ProfileAvatar } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import type { LinksTemplateProps } from "./types";

/** Clássico: a experiência familiar de um agregador de links, tudo centralizado. */
export function ClassicLayout({ tenantSlug, page, location, links, shortcuts, preview }: LinksTemplateProps) {
  const { header, style } = page;
  return <div className="mx-auto flex w-full max-w-md flex-col items-center px-5 pb-10 pt-8 @md/links:pt-12">
    <ProfileAvatar url={header.avatarUrl} size={96} />
    <h1 id="public-links-heading" className="m-0 mt-4 text-center font-display text-[28px] font-medium leading-[1.1] tracking-tight text-balance [overflow-wrap:anywhere]">{header.title}</h1>
    {header.showLocation ? <LocationLine location={location} className="mt-2 justify-center text-muted" /> : null}
    {header.description ? <p className="m-0 mt-2 max-w-sm text-center text-[15px] leading-6 text-muted [overflow-wrap:anywhere]">{header.description}</p> : null}
    <Shortcuts items={shortcuts} variant="pills" className="mt-5" />
    <LinkList links={links} label="Links" className="mt-6 grid w-full gap-3">
      {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="center" preview={preview} />}
    </LinkList>
  </div>;
}
