import { useMemo } from "react";
import type { PublicChurch } from "../../shared/api/churches";
import type { PublicLink } from "../../shared/api/links";
import type { LinksPageConfig } from "../../shared/api/linksPage";
import type { Tenant } from "../../shared/api/tenants";
import { resolveParishCover } from "../../shared/lib/parishCover";
import { buildShortcuts } from "./buildShortcuts";
import { publicLinksOf } from "./publicLinks";
import { linksTemplates } from "./templates/registry";
import { resolveLinksPage } from "./templates/resolve";

type Props = {
  tenantSlug: string;
  tenant: Pick<Tenant, "name" | "cidade" | "estado" | "communityEnabled" | "homeHeader">;
  config: LinksPageConfig | null | undefined;
  links: PublicLink[];
  /** `undefined` enquanto carrega; `null` quando o mapa de igrejas não está disponível. */
  churches?: PublicChurch[] | null;
  /** Prévia no painel: os links não navegam nem registram cliques. */
  preview?: boolean;
};

/**
 * A página pública de links. É a mesma árvore na rota pública e na prévia do painel; o que muda
 * é o modelo (`config.template`), que decide a composição. A largura vem do próprio contêiner
 * (container queries), então a prévia de 390 px mostra exatamente o layout de um celular.
 */
export function LinksPageView({ tenantSlug, tenant, config, links, churches, preview = false }: Props) {
  const page = useMemo(() => resolveLinksPage(config, tenant.name), [config, tenant.name]);
  const visible = useMemo(() => publicLinksOf(links), [links]);
  const shortcuts = useMemo(() => buildShortcuts(tenantSlug, { ...page.shortcuts, community: tenant.communityEnabled && page.shortcuts.community }, churches), [tenantSlug, page.shortcuts, churches, tenant.communityEnabled]);
  const coverUrl = resolveParishCover({
    headerConfig: { imageUrl: page.header.coverUrl || tenant.homeHeader?.imageUrl },
    churches: churches ?? [],
  });
  const { Layout } = linksTemplates[page.template];

  return <div data-template={page.template} className="@container/links min-w-0 bg-canvas text-ink">
    <Layout
      tenantSlug={tenantSlug}
      page={page}
      location={[tenant.cidade, tenant.estado].filter(Boolean).join(" · ")}
      links={visible}
      shortcuts={shortcuts}
      coverUrl={coverUrl}
      coverOpacity={Math.min(1, Math.max(0, tenant.homeHeader?.imageOpacity ?? 1))}
      preview={preview}
    />
  </div>;
}
