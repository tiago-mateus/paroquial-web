import { LINKS_TEMPLATE_IDS, type LinksTemplateId } from "../../../shared/api/linksPage";
import { ClassicLayout } from "./ClassicLayout";
import { CompactLayout } from "./CompactLayout";
import { FeaturedLayout } from "./FeaturedLayout";
import { InstitutionalLayout } from "./InstitutionalLayout";
import { MinimalLayout } from "./MinimalLayout";
import { MosaicLayout } from "./MosaicLayout";
import { ClassicThumbnail, CompactThumbnail, FeaturedThumbnail, InstitutionalThumbnail, MinimalThumbnail, MosaicThumbnail } from "./thumbnails";
import type { LinksTemplateDefinition, ResolvedLinkStyle, TemplateCapabilities } from "./types";

const baseStyle: ResolvedLinkStyle = {
  appearance: "default", background: null, text: null, icon: null, radius: "md",
  showIcons: true, showDescriptions: false, showDomains: false, align: "start", overrideLinks: false,
};

const none: TemplateCapabilities = {
  cover: false, avatar: false, description: false, location: false, appearance: false, colors: false, radius: false,
  icons: false, descriptions: false, domains: false, align: false, featured: false, featuredImage: false,
};

/**
 * Registro central dos modelos. Para criar um novo, acrescente o identificador em
 * `LINKS_TEMPLATE_IDS`, componha um Layout com as peças de `features/links` e registre-o aqui.
 */
export const linksTemplates: Record<LinksTemplateId, LinksTemplateDefinition> = {
  classic: {
    id: "classic", name: "Clássico", summary: "Foto de perfil, nome e botões empilhados.",
    shortcutsStyle: "Pílulas após os links",
    capabilities: { ...none, avatar: true, description: true, location: true, appearance: true, colors: true, radius: true, icons: true, descriptions: true, domains: true },
    styleDefaults: { ...baseStyle, radius: "full", align: "center" },
    Layout: ClassicLayout, Thumbnail: ClassicThumbnail,
  },
  institutional: {
    id: "institutional", name: "Institucional", summary: "Capa fotográfica e identificação em áreas próprias, com uma grade de canais.",
    shortcutsStyle: "Faixa com contexto para cada destino",
    capabilities: { ...none, cover: true, description: true, location: true, appearance: true, colors: true, radius: true, icons: true, descriptions: true, domains: true, align: true },
    styleDefaults: { ...baseStyle, showDescriptions: true },
    Layout: InstitutionalLayout, Thumbnail: InstitutionalThumbnail,
  },
  minimal: {
    id: "minimal", name: "Minimalista", summary: "Cabeçalho tipográfico e links separados por filetes.",
    shortcutsStyle: "Linha de texto após os links",
    capabilities: { ...none, avatar: true, description: true, location: true, appearance: true, colors: true, radius: true, icons: true, descriptions: true, domains: true, align: true },
    styleDefaults: { ...baseStyle, appearance: "minimal", radius: "none", showDescriptions: true },
    Layout: MinimalLayout, Thumbnail: MinimalThumbnail,
  },
  compact: {
    id: "compact", name: "Compacto", summary: "Lista densa com identificação lateral em telas largas.",
    shortcutsStyle: "Botões alinhados após os links",
    capabilities: { ...none, avatar: true, description: true, location: true, appearance: true, colors: true, radius: true, icons: true, descriptions: true, domains: true },
    styleDefaults: baseStyle,
    Layout: CompactLayout, Thumbnail: CompactThumbnail,
  },
  featured: {
    id: "featured", name: "Destaque", summary: "Espaço editorial para campanhas e inscrições, com os outros canais ao lado em telas largas.",
    shortcutsStyle: "Pílulas após os links",
    capabilities: { ...none, avatar: true, description: true, location: true, appearance: true, colors: true, radius: true, icons: true, descriptions: true, domains: true, featured: true, featuredImage: true },
    styleDefaults: { ...baseStyle, radius: "lg", showDescriptions: true },
    Layout: FeaturedLayout, Thumbnail: FeaturedThumbnail,
  },
  mosaic: {
    id: "mosaic", name: "Mosaico", summary: "Identificação lateral e grade de cartões com ícones em evidência.",
    shortcutsStyle: "Blocos após a grade",
    capabilities: { ...none, avatar: true, description: true, location: true, appearance: true, colors: true, radius: true, descriptions: true, featured: true },
    styleDefaults: { ...baseStyle, radius: "lg", showDescriptions: true },
    Layout: MosaicLayout, Thumbnail: MosaicThumbnail,
  },
};

export const linksTemplateList = LINKS_TEMPLATE_IDS.map((id) => linksTemplates[id]);
