import { ArrowUpRight, Pencil } from "lucide-react";
import type { PublicLink } from "../../shared/api/links";
import { SkeletonShape } from "../../shared/components/PublicSkeleton";
import { getLinkDestination, resolveLinkColor, resolveLinkIcon, resolveLinkTemplate } from "./linkPresentation";

const linkCardLayout = "grid min-h-20 grid-cols-[2.5rem_minmax(0,1fr)_1.25rem] items-center gap-3 px-4 py-3.5";

export function PublicLinkCardSkeleton({ short = false }: { short?: boolean }) {
  return (
    <div className={`${linkCardLayout} rounded-xl border border-neutral-200 bg-neutral-50`}>
      <SkeletonShape className="size-10 rounded-xl" />
      <div className="min-w-0 space-y-2">
        <SkeletonShape className={`h-4 max-w-48 rounded ${short ? "w-3/5" : "w-4/5"}`} />
        <SkeletonShape className="h-3 w-2/5 max-w-24 rounded" />
      </div>
      <SkeletonShape className="size-3.5 justify-self-center rounded" />
    </div>
  );
}

/** Cartão de um canal na lista do painel e no editor de canais. A página pública usa `LinkItem`. */
export function PublicLinkPreview({ link, onEdit, disabled, editing = Boolean(onEdit) }: { link: PublicLink; onEdit?: () => void; disabled?: boolean; editing?: boolean }) {
  const template = resolveLinkTemplate(link);
  const props = { className: `${linkCardLayout} ${template.container} group w-full text-left focus-visible:outline-2 focus-visible:outline-focus`, style: template.containerStyle(resolveLinkColor(link)) };
  return onEdit ? <button {...props} type="button" disabled={disabled} aria-label={`Editar canal ${link.title}`} onClick={onEdit}><LinkCardContent link={link} editing={editing} /></button> : <span {...props}><LinkCardContent link={link} editing={editing} /></span>;
}

function LinkCardContent({ link, editing }: { link: PublicLink; editing: boolean }) {
  const destination = getLinkDestination(link.url);
  const color = resolveLinkColor(link);
  const Icon = resolveLinkIcon(link);
  const ActionIcon = editing ? Pencil : ArrowUpRight;
  const template = resolveLinkTemplate(link);

  return <>
    <span
      className={`grid h-10 w-10 place-items-center ${template.iconShape}`}
      style={{ backgroundColor: template.iconBg(color), color: template.iconColor(color) }}
    >
      <Icon aria-hidden="true" size={20} />
    </span>
    <span className="min-w-0">
      <strong className={`block [overflow-wrap:anywhere] text-base font-bold leading-6 ${template.title}`}>{link.title}</strong>
      {destination ? <small className={`mt-1 block [overflow-wrap:anywhere] text-[13px] leading-[18px] ${template.subtitle}`}>{destination}</small> : null}
    </span>
    <span className={`grid h-5 w-5 place-items-center ${template.action}`}>
      <ActionIcon aria-hidden="true" size={18} />
    </span>
  </>;
}
