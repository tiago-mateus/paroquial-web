import type { PublicLink } from "../../shared/api/links";
import { normalizeLinkUrl } from "./linkPresentation";

/** Links que a página pública mostra: ativos, com título e destino válidos, na ordem configurada. */
export function publicLinksOf(links: PublicLink[]) {
  return links
    .filter((link) => link.isActive !== false && link.title.trim() && normalizeLinkUrl(link.url))
    .sort((first, second) => first.order - second.order);
}
