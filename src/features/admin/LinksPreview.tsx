import { Expand, Monitor, Smartphone } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { PublicChurch } from "../../shared/api/churches";
import type { PublicLink } from "../../shared/api/links";
import type { LinksPageConfig } from "../../shared/api/linksPage";
import type { Tenant } from "../../shared/api/tenants";
import { buttonClasses } from "../../shared/styles/controls";
import { LinksPageView } from "../links/LinksPageView";

type Version = { config: LinksPageConfig | null | undefined; links: PublicLink[] };

type Props = {
  tenantSlug: string;
  tenant: Tenant;
  draft: Version;
  published: Version;
  churches: PublicChurch[] | null | undefined;
  dirty: boolean;
};

const devices = {
  mobile: { label: "Celular", width: 390, height: 844, Icon: Smartphone },
  desktop: { label: "Desktop", width: 1440, height: 900, Icon: Monitor },
} as const;

type Device = keyof typeof devices;

/** Renderiza na largura do dispositivo e reduz só a escala visual para caber no painel. */
function PreviewCanvas({ device, source, tenantSlug, tenant, churches }: Pick<Props, "tenantSlug" | "tenant" | "churches"> & { device: Device; source: Version }) {
  const { width, height } = devices[device];
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ available: number; content: number }>({ available: width, content: height });
  const scale = Math.min(1, size.available / width);

  useLayoutEffect(() => {
    const viewport = frame.current;
    const content = canvas.current;
    if (!viewport || !content) return;
    const measure = () => {
      const available = viewport.clientWidth;
      const contentHeight = content.offsetHeight;
      if (available > 0 && contentHeight > 0) {
        setSize((current) => current.available === available && current.content === contentHeight
          ? current
          : { available, content: contentHeight });
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return <div ref={frame} role="region" aria-label="Prévia rolável da página de links" tabIndex={0}
    data-preview-device={device}
    className={`mx-auto max-h-[min(38rem,62dvh)] w-full min-w-0 overflow-auto overscroll-contain rounded-xl border border-line bg-canvas outline-offset-2 [scrollbar-gutter:stable] ${device === "mobile" ? "max-w-[392px]" : ""}`}>
    <div className="relative mx-auto overflow-hidden" style={{ width: width * scale, height: Math.ceil(size.content * scale) }}>
      <div ref={canvas} inert aria-hidden="true" className="absolute top-0 left-0 origin-top-left bg-canvas"
        style={{ width, minHeight: height, transform: `scale(${scale})` }}>
        <LinksPageView preview tenantSlug={tenantSlug} tenant={tenant} config={source.config} links={source.links} churches={churches} />
      </div>
    </div>
  </div>;
}

export function LinksPreview({ tenantSlug, tenant, draft, published, churches, dirty }: Props) {
  const [view, setView] = useState<"draft" | "published">("draft");
  const [device, setDevice] = useState<Device>("mobile");
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const showingDraft = dirty && view === "draft";
  const source = showingDraft ? draft : published;
  const versionMessage = !dirty ? "Esta é a página publicada."
    : showingDraft ? "Rascunho com alterações ainda não publicadas."
    : "Versão publicada, sem as alterações em edição.";

  useLayoutEffect(() => {
    if (!expanded || !dialog.current) return;
    const node = dialog.current;
    const overflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      if (node.open) node.close();
      document.body.style.overflow = overflow;
    };
  }, [expanded]);

  const controls = <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div role="group" aria-label="Dispositivo da prévia" className="flex flex-wrap gap-1">
        {(Object.keys(devices) as Device[]).map((id) => {
          const { Icon, label } = devices[id];
          return <button key={id} type="button" aria-pressed={device === id} onClick={() => setDevice(id)}
            className={device === id ? buttonClasses.primary.md : buttonClasses.ghost.md}>
            <Icon aria-hidden="true" size={16} />{label}
          </button>;
        })}
      </div>
      {dirty ? <div role="group" aria-label="Versão da prévia" className="flex flex-wrap gap-1">
        <button type="button" aria-pressed={showingDraft} onClick={() => setView("draft")} className={showingDraft ? buttonClasses.secondary.md : buttonClasses.ghost.md}>Rascunho</button>
        <button type="button" aria-pressed={!showingDraft} onClick={() => setView("published")} className={!showingDraft ? buttonClasses.secondary.md : buttonClasses.ghost.md}>Publicado</button>
      </div> : null}
    </div>
    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm text-muted">
      <p className="m-0" role="status">{versionMessage}</p>
      <p className="m-0 whitespace-nowrap">{devices[device].width} px</p>
    </div>
    <PreviewCanvas key={device} device={device} source={source} tenantSlug={tenantSlug} tenant={tenant} churches={churches} />
  </>;

  return <section aria-labelledby="links-preview-heading" className="min-w-0 @3xl/admin:sticky @3xl/admin:top-6">
    <div className="grid gap-3 rounded-2xl border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="links-preview-heading" className="m-0 font-display text-xl">Prévia da página</h2>
        <button ref={expandButton} type="button" aria-haspopup="dialog" className={buttonClasses.ghost.md} onClick={() => setExpanded(true)}>
          <Expand aria-hidden="true" size={16} />Ampliar prévia
        </button>
      </div>
      {expanded ? null : controls}
    </div>
    {expanded ? <dialog ref={dialog} aria-labelledby="links-preview-dialog-title"
      onClose={() => { setExpanded(false); expandButton.current?.focus({ preventScroll: true }); }}
      className="m-auto max-h-[92dvh] w-[calc(100%_-_1rem)] max-w-7xl overflow-auto rounded-2xl border border-line bg-surface p-3 text-ink backdrop:bg-black/40 sm:p-5">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="links-preview-dialog-title" className="m-0 font-display text-xl">Prévia da página de links</h2>
          <button type="button" className={buttonClasses.secondary.md} onClick={() => dialog.current?.close()}>Fechar</button>
        </div>
        {controls}
      </div>
    </dialog> : null}
  </section>;
}
