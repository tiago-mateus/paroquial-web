import {
  LEGACY_LINKS_TEMPLATE, LINK_APPEARANCES, LINK_RADII, LINKS_PAGE_LIMITS, NEW_PARISH_LINKS_TEMPLATE,
  isLinksTemplateId, safeImageUrl, type LinksPageConfig,
} from "../../../shared/api/linksPage";
import { isHexColor } from "../../../shared/lib/color";
import { linksTemplates } from "./registry";
import type { ResolvedLinksPage } from "./types";

const flag = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
const color = (value?: string | null) => (isHexColor(value) ? value.trim().toLowerCase() : null);

/**
 * Transforma a configuração gravada (qualquer parte pode faltar ou estar inválida) na que a página usa.
 * Sem configuração gravada, a paróquia mantém o modelo Institucional que já tinha.
 *
 * Ajustes que o modelo escolhido não suporta continuam gravados, mas não se aplicam: assim
 * trocar de modelo e voltar não perde nada.
 */
export function resolveLinksPage(raw: LinksPageConfig | null | undefined, tenantName: string): ResolvedLinksPage {
  const template = isLinksTemplateId(raw?.template) ? raw.template : raw ? NEW_PARISH_LINKS_TEMPLATE : LEGACY_LINKS_TEMPLATE;
  const { capabilities: can, styleDefaults: defaults } = linksTemplates[template];
  const style = raw?.linkStyle ?? {};
  const header = raw?.header ?? {};
  const shortcuts = raw?.shortcuts ?? {};

  return {
    template,
    header: {
      avatarUrl: can.avatar ? safeImageUrl(header.avatarUrl) : null,
      coverUrl: can.cover ? safeImageUrl(header.coverUrl) : null,
      title: header.title?.trim().slice(0, LINKS_PAGE_LIMITS.title) || tenantName,
      description: can.description ? header.description?.trim().slice(0, LINKS_PAGE_LIMITS.description) ?? "" : "",
      showLocation: can.location ? flag(header.showLocation, true) : true,
    },
    style: {
      appearance: (can.appearance && LINK_APPEARANCES.find((item) => item === style.appearance)) || defaults.appearance,
      background: can.colors ? color(style.background) : null,
      text: can.colors ? color(style.text) : null,
      icon: can.colors ? color(style.icon) : null,
      radius: (can.radius && LINK_RADII.find((item) => item === style.radius)) || defaults.radius,
      showIcons: can.icons ? flag(style.showIcons, defaults.showIcons) : defaults.showIcons,
      showDescriptions: can.descriptions ? flag(style.showDescriptions, defaults.showDescriptions) : defaults.showDescriptions,
      showDomains: can.domains ? flag(style.showDomains, defaults.showDomains) : defaults.showDomains,
      align: can.align && (style.align === "center" || style.align === "start") ? style.align : defaults.align,
      overrideLinks: flag(style.overrideLinks, false),
    },
    shortcuts: {
      enabled: flag(shortcuts.enabled, true),
      agenda: flag(shortcuts.agenda, true),
      churches: flag(shortcuts.churches, true),
      ...(shortcuts.community === true ? { community: true } : {}),
      portal: flag(shortcuts.portal, true),
    },
  };
}
