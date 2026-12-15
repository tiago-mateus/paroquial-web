import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import type { PublicLink } from "../../../shared/api/links";
import type { LinkAppearance, LinkRadius, LinksTemplateId } from "../../../shared/api/linksPage";

/** Estilo dos links já com todos os padrões aplicados. */
export type ResolvedLinkStyle = {
  appearance: LinkAppearance;
  background: string | null;
  text: string | null;
  icon: string | null;
  radius: LinkRadius;
  showIcons: boolean;
  showDescriptions: boolean;
  showDomains: boolean;
  align: "start" | "center";
  overrideLinks: boolean;
};

export type ResolvedLinksPage = {
  template: LinksTemplateId;
  header: {
    avatarUrl: string | null;
    coverUrl: string | null;
    title: string;
    description: string;
    showLocation: boolean;
  };
  style: ResolvedLinkStyle;
  shortcuts: { enabled: boolean; agenda: boolean; churches: boolean; community?: boolean; portal: boolean };
};

export type ShortcutId = "agenda" | "churches" | "portal" | "community";
export type ShortcutItem = { id: ShortcutId; label: string; hint: string; href: string; icon: LucideIcon };

export type LinksTemplateProps = {
  tenantSlug: string;
  page: ResolvedLinksPage;
  /** "Cidade · UF", vazio quando a paróquia não informou. */
  location: string;
  links: PublicLink[];
  shortcuts: ShortcutItem[];
  /** Capa já resolvida (configurada, da página inicial ou foto de uma igreja). */
  coverUrl: string | null;
  coverOpacity: number;
  /** Na prévia do painel os links não registram cliques. */
  preview: boolean;
};

/** O que cada modelo sabe personalizar. O painel exibe somente os controles compatíveis. */
export type TemplateCapabilities = {
  cover: boolean;
  avatar: boolean;
  description: boolean;
  location: boolean;
  appearance: boolean;
  colors: boolean;
  radius: boolean;
  icons: boolean;
  descriptions: boolean;
  domains: boolean;
  align: boolean;
  /** Suporta links destacados. */
  featured: boolean;
  /** Os links destacados podem ter imagem. */
  featuredImage: boolean;
};

export type LinksTemplateDefinition = {
  id: LinksTemplateId;
  name: string;
  summary: string;
  /** Como os atalhos internos aparecem neste modelo, para o painel. */
  shortcutsStyle: string;
  capabilities: TemplateCapabilities;
  /** Padrões do estilo dos links quando a paróquia não configurou o campo. */
  styleDefaults: ResolvedLinkStyle;
  Layout: ComponentType<LinksTemplateProps>;
  Thumbnail: ComponentType;
};
