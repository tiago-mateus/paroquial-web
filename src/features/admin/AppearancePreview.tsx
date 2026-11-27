import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { Expand, ImageIcon } from 'lucide-react';
import { useRef, useState, type CSSProperties } from 'react';
import type { HomeHeaderConfig, Tenant } from '../../shared/api/tenants';
import { getBrazilianWhatsappHref } from '../../shared/lib/phone';
import { buttonClasses } from '../../shared/styles/controls';
import { HomeHeader } from '../home/HomeHeader';

type AppearancePreviewProps = {
  tenantSlug: string;
  tenant: Tenant;
  header: HomeHeaderConfig;
  source: string | null;
  previewStyle: CSSProperties;
  contextualOnlyOnDesktop: boolean;
  edit: (target: 'image' | 'secretary' | 'confessions' | 'identity') => void;
};

export function AppearancePreview({ tenantSlug, tenant, header, source, previewStyle, contextualOnlyOnDesktop, edit }: AppearancePreviewProps) {
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const schedule = tenant.confessionSchedule ?? [];
  const preview = (wide = false) => <HomeHeader preview={!wide} tenantName={tenant.name}
    cidade={[tenant.cidade, tenant.estado].filter(Boolean).join(' · ')} headerConfig={{ ...header, imageUrl: source }}
    linksHref={publicParishPath("links", tenantSlug)} agendaHref={publicParishPath("calendar", tenantSlug)}
    contactHref={getBrazilianWhatsappHref(tenant.telefone)} confessionSchedule={schedule}
    onPreviewEdit={wide ? undefined : edit} />;

  return <>
  <section aria-labelledby="cover-preview-heading" className={`min-w-0 @3xl/admin:sticky @3xl/admin:top-6 ${contextualOnlyOnDesktop ? 'hidden @3xl/admin:block' : ''}`}>
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 id="cover-preview-heading" className="m-0 text-sm font-bold">Sua capa</h2>
      <button type="button" className={buttonClasses.ghost.md} onClick={() => setExpanded(true)}><Expand size={16} aria-hidden="true" />Ampliar prévia</button>
    </div>
    <div style={previewStyle} className="relative mx-auto min-w-0 rounded-2xl bg-canvas text-ink">
      {preview()}
      <button type="button" onClick={() => edit('image')} aria-label="Personalizar imagem pela prévia" className={buttonClasses.secondary.md + ' absolute right-3 top-3 bg-surface'}><ImageIcon size={16} aria-hidden="true" />Foto</button>
    </div>
  </section>
  {expanded ? <dialog ref={node => { dialog.current = node; if (node && !node.open) node.showModal(); }} onClose={() => setExpanded(false)} aria-labelledby="expanded-cover-title" className="m-auto max-h-[90dvh] w-[min(94vw,64rem)] max-w-none overflow-auto rounded-2xl bg-surface p-4 text-ink backdrop:bg-black/40">
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 id="expanded-cover-title" className="m-0 font-display text-xl">Prévia da página inicial</h2>
      <button type="button" className={buttonClasses.secondary.md} onClick={() => dialog.current?.close()}>Fechar</button>
    </div>
    <div style={previewStyle} className="rounded-2xl bg-canvas text-ink">{preview(true)}</div>
  </dialog> : null}
  </>;
}
