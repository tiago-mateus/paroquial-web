import { LinkItem } from "../LinkItem";
import { LinkList } from "../LinkList";
import { ProfileAvatar } from "../ProfileAvatar";
import { Shortcuts } from "../Shortcuts";
import type { LinksTemplateProps } from "./types";

/** Minimalista: cabeçalho tipográfico, foto opcional e links como linhas separadas por filetes. */
export function MinimalLayout({ tenantSlug, page, location, links, shortcuts, preview }: LinksTemplateProps) {
  const { header, style } = page;
  const centered = style.align === "center";
  return <div className={`mx-auto w-full max-w-xl px-6 pb-12 pt-6 @md/links:pt-10 ${centered ? "text-center" : ""}`}>
    <header>
      {header.avatarUrl ? <ProfileAvatar url={header.avatarUrl} size={64} rounded="rounded-lg" className={`mb-4 ${centered ? "mx-auto" : ""}`} /> : null}
      {header.showLocation && location ? <p className="m-0 mb-2 text-xs font-bold uppercase tracking-[0.16em] text-muted [overflow-wrap:anywhere]">{location}</p> : null}
      <h1 id="public-links-heading" className="m-0 font-display text-[2rem] font-medium leading-[1.08] tracking-tight text-balance [overflow-wrap:anywhere] @md/links:text-[2.75rem]">{header.title}</h1>
      {header.description ? <p className={`m-0 mt-4 max-w-md text-base leading-7 text-muted [overflow-wrap:anywhere] ${centered ? "mx-auto" : ""}`}>{header.description}</p> : null}
    </header>
    <LinkList links={links} label="Links" className={`mt-5 text-left ${style.appearance === "minimal" ? "border-t border-line" : "grid gap-3"}`}>
      {(link) => <LinkItem link={link} tenantSlug={tenantSlug} style={style} shape="editorial" preview={preview} />}
    </LinkList>
    <Shortcuts items={shortcuts} variant="text" align={centered ? "center" : "start"} className={`mt-6 ${centered ? "[&_ul]:justify-center" : ""}`} />
  </div>;
}
