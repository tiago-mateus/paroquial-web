/**
 * Configuração da página pública de links, guardada por paróquia em `Tenant.linksPage`.
 * Todos os campos são opcionais: o que não estiver gravado usa o padrão do modelo escolhido,
 * então trocar de modelo nunca apaga ajustes feitos para outro.
 */
export const LINKS_TEMPLATE_IDS = ["classic", "institutional", "minimal", "compact", "featured", "mosaic"] as const;
export type LinksTemplateId = (typeof LINKS_TEMPLATE_IDS)[number];

/** Novas paróquias começam no Clássico. */
export const NEW_PARISH_LINKS_TEMPLATE: LinksTemplateId = "classic";
/** Paróquias sem configuração gravada mantêm a aparência que já tinham. */
export const LEGACY_LINKS_TEMPLATE: LinksTemplateId = "institutional";

export const LINK_APPEARANCES = ["default", "filled", "outline", "minimal"] as const;
export type LinkAppearance = (typeof LINK_APPEARANCES)[number];

export const LINK_RADII = ["none", "sm", "md", "lg", "full"] as const;
export type LinkRadius = (typeof LINK_RADII)[number];

export type LinksPageHeaderConfig = {
  avatarUrl?: string | null;
  coverUrl?: string | null;
  title?: string | null;
  description?: string | null;
  showLocation?: boolean;
};

export type LinksPageStyleConfig = {
  appearance?: LinkAppearance;
  /** Cor de fundo comum a todos os links. Vazio usa a cor de cada link. */
  background?: string | null;
  text?: string | null;
  icon?: string | null;
  radius?: LinkRadius;
  showIcons?: boolean;
  showDescriptions?: boolean;
  showDomains?: boolean;
  align?: "start" | "center";
  /** Aplica o estilo da página também aos links que têm modelo próprio. */
  overrideLinks?: boolean;
};

export type LinksPageShortcutsConfig = {
  enabled?: boolean;
  agenda?: boolean;
  churches?: boolean;
  community?: boolean;
  portal?: boolean;
};

export type LinksPageConfig = {
  version?: 1;
  template?: LinksTemplateId;
  header?: LinksPageHeaderConfig;
  linkStyle?: LinksPageStyleConfig;
  shortcuts?: LinksPageShortcutsConfig;
};

export const LINKS_PAGE_LIMITS = { title: 80, description: 160, linkDescription: 120 } as const;

export function isLinksTemplateId(value: unknown): value is LinksTemplateId {
  return typeof value === "string" && (LINKS_TEMPLATE_IDS as readonly string[]).includes(value);
}

/** Aceita somente endereços http(s) completos; devolve a mensagem de erro, se houver. */
export function imageUrlError(value?: string | null) {
  if (!value?.trim()) return undefined;
  try {
    return ["http:", "https:"].includes(new URL(value.trim()).protocol) ? undefined : "Use um endereço que comece com https:// ou http://.";
  } catch {
    return "Use um endereço completo, começando com https:// ou http://.";
  }
}

/**
 * Regras que a API aplica ao gravar `linksPage` (e que a demonstração reproduz).
 * Devolve a primeira violação, ou undefined quando a configuração é aceitável.
 */
export function linksPageError(config: unknown): string | undefined {
  if (config === null || config === undefined) return undefined;
  if (typeof config !== "object" || Array.isArray(config)) return "linksPage deve ser um objeto.";
  const { version, template, header, linkStyle, shortcuts } = config as Record<string, unknown>;
  if (version !== undefined && version !== 1) return "Versão de linksPage não suportada.";
  if (template !== undefined && !isLinksTemplateId(template)) return "Modelo desconhecido.";
  for (const [name, value] of Object.entries({ header, linkStyle, shortcuts })) {
    if (value !== undefined && (value === null || typeof value !== "object" || Array.isArray(value))) return `${name} deve ser um objeto.`;
  }
  const head = (header ?? {}) as Record<string, unknown>;
  const style = (linkStyle ?? {}) as Record<string, unknown>;
  for (const key of ["avatarUrl", "coverUrl"]) {
    const value = head[key];
    if (value != null && (typeof value !== "string" || imageUrlError(value))) return `${key} deve ser um endereço http(s).`;
  }
  if (typeof head.title === "string" && head.title.length > LINKS_PAGE_LIMITS.title) return "Nome exibido muito longo.";
  if (typeof head.description === "string" && head.description.length > LINKS_PAGE_LIMITS.description) return "Descrição muito longa.";
  if (style.appearance !== undefined && !(LINK_APPEARANCES as readonly unknown[]).includes(style.appearance)) return "Estilo de link inválido.";
  if (style.radius !== undefined && !(LINK_RADII as readonly unknown[]).includes(style.radius)) return "Arredondamento inválido.";
  if (style.align !== undefined && style.align !== "start" && style.align !== "center") return "Alinhamento inválido.";
  for (const key of ["background", "text", "icon"]) {
    const value = style[key];
    if (value != null && (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value))) return `${key} deve ser uma cor #rrggbb.`;
  }
  return undefined;
}

/** Devolve a URL se for http(s); caso contrário, null. Usado ao renderizar dados vindos da API. */
export function safeImageUrl(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed && !imageUrlError(trimmed) ? trimmed : null;
}
