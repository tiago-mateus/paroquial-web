import type { PublicLink, UpsertLinkRequest } from "../../shared/api/links";

/** Corpo de edição de um canal a partir do registro atual, preservando todos os campos configuráveis. */
export function linkRequest(item: PublicLink, order: number): UpsertLinkRequest {
  return {
    title: item.title, url: item.url, description: item.description ?? null, iconKey: item.iconKey, colorKey: item.colorKey, color: item.color,
    variant: item.variant, featured: item.featured ?? false, imageUrl: item.imageUrl ?? null, order, isActive: item.isActive,
  };
}
