import { useState } from "react";
import type { PublicChurch } from "../../shared/api/churches";
import type { PublicLink } from "../../shared/api/links";
import type { LinksPageConfig } from "../../shared/api/linksPage";
import type { Tenant } from "../../shared/api/tenants";
import { LinksPageView } from "../links/LinksPageView";

type Props = {
  tenantSlug: string;
  tenant: Tenant;
  draft: { config: LinksPageConfig; links: PublicLink[] };
  published: { config: LinksPageConfig | null | undefined; links: PublicLink[] };
  churches: PublicChurch[] | null | undefined;
  dirty: boolean;
};

/**
 * Prévia do celular com a mesma `LinksPageView` da página pública e os dados reais da paróquia.
 * Mostra o rascunho; quando há alterações, permite conferir também o que está publicado.
 */
export function LinksPreview({ tenantSlug, tenant, draft, published, churches, dirty }: Props) {
  const [view, setView] = useState<"draft" | "published">("draft");
  const showing = dirty ? view : "draft";
  const source = showing === "draft" ? draft : published;
  const option = (value: "draft" | "published", label: string) =>
    <button type="button" aria-pressed={showing === value} onClick={() => setView(value)} className={`min-h-11 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-focus ${showing === value ? "bg-primary text-white" : "text-primary hover:bg-selection"}`}>{label}</button>;

  return <section aria-labelledby="links-preview-heading" className="min-w-0 @3xl/admin:sticky @3xl/admin:top-6">
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <h2 id="links-preview-heading" className="m-0 text-sm font-bold">Prévia no celular</h2>
      {dirty ? <div role="group" aria-label="Versão exibida na prévia" className="flex gap-1">{option("draft", "Rascunho")}{option("published", "Publicado")}</div> : null}
    </div>
    <p className="m-0 mb-3 text-sm text-muted" role="status">{!dirty ? "Esta é a página publicada." : showing === "draft" ? "Rascunho com alterações ainda não publicadas." : "Versão publicada, sem as alterações em edição."}</p>
    <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[2rem] border-[6px] border-ink bg-canvas">
      <div role="region" aria-label="Prévia rolável da página de links" tabIndex={0} className="h-[min(40rem,calc(100dvh-11rem))] overflow-y-auto overscroll-contain">
        <div inert aria-hidden="true">
          <LinksPageView preview tenantSlug={tenantSlug} tenant={tenant} config={source.config} links={source.links} churches={churches} />
        </div>
      </div>
    </div>
  </section>;
}
