import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { Expand } from 'lucide-react';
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
  edit?: (target: 'image' | 'secretary' | 'confessions' | 'identity') => void;
};

export function AppearancePreview({ tenantSlug, tenant, header, source, previewStyle, edit }: AppearancePreviewProps) {
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const schedule = tenant.confessionSchedule ?? [];
  const preview = (wide = false) => (
    <HomeHeader
      preview={!wide}
      tenantName={tenant.name}
      cidade={[tenant.cidade, tenant.estado].filter(Boolean).join(' · ')}
      headerConfig={{ ...header, imageUrl: source }}
      linksHref={publicParishPath("links", tenantSlug)}
      agendaHref={publicParishPath("calendar", tenantSlug)}
      contactHref={getBrazilianWhatsappHref(tenant.telefone)}
      confessionSchedule={schedule}
      onPreviewEdit={wide ? undefined : edit}
    />
  );

  return (
    <>
      <section aria-label="Prévia da capa" className="min-w-0">
        <div
          style={previewStyle}
          className="relative mx-auto min-w-0 overflow-hidden rounded-2xl border border-line/80 bg-canvas text-ink"
        >
          <div className="max-h-56 overflow-hidden @3xl/admin:max-h-none">
            {preview()}
          </div>
          <button
            type="button"
            aria-label="Ampliar prévia"
            onClick={() => setExpanded(true)}
            className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-xl border border-line/70 bg-surface/92 text-ink shadow-sm backdrop-blur-sm transition-colors hover:bg-selection hover:text-primary focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Expand size={15} aria-hidden="true" />
          </button>
        </div>
      </section>
      {expanded ? (
        <dialog
          ref={node => { dialog.current = node; if (node && !node.open) node.showModal(); }}
          onClose={() => setExpanded(false)}
          aria-labelledby="expanded-cover-title"
          className="m-auto max-h-[90dvh] w-[min(94vw,64rem)] max-w-none overflow-auto rounded-2xl border border-line bg-surface p-4 text-ink shadow-2xl backdrop:bg-black/40"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="expanded-cover-title" className="m-0 font-display text-xl font-medium">Prévia da página inicial</h2>
            <button type="button" className={buttonClasses.secondary.md} onClick={() => dialog.current?.close()}>Fechar</button>
          </div>
          <div style={previewStyle} className="overflow-hidden rounded-2xl bg-canvas text-ink">{preview(true)}</div>
        </dialog>
      ) : null}
    </>
  );
}
