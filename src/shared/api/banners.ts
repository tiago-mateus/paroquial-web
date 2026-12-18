import { apiFetch } from "./http";
import { freemiumEnabled, integratedParishContent, integratedTenant, launchMode } from "../launchMode";

export type BannerModel = "institutional" | "editorial" | "contemporary" | "minimal" | "cinematic" | "campaign";
export type BannerPalette = "parish" | "green" | "purple" | "gold" | "marian" | "red" | "terracotta" | "neutral" | "petrol" | "white-gold" | "rose" | "mono" | "custom";
export type BannerGradientStyle = "soft" | "institutional" | "intense" | "cinematic" | "mono" | "duotone" | "transparent";
export type BannerGradientDirection = "up" | "down" | "right" | "left" | "diagonal" | "radial";
export type BannerTypography = "institutional" | "editorial" | "contemporary" | "minimal";

export type BannerVisual = {
  version: 1;
  model: BannerModel;
  palette?: BannerPalette;
  colors?: { start: string; end: string };
  gradient?: {
    style?: BannerGradientStyle;
    direction?: BannerGradientDirection;
    opacity?: number;
    intensity?: number;
    transition?: number;
  };
  artwork?: { showTitle?: boolean; showMessage?: boolean };
  image?: { x?: number; y?: number; fit?: "cover" | "contain" };
  typography?: BannerTypography;
  align?: "left" | "center" | "right";
  position?: "top" | "center" | "bottom";
};

export type PublicHomeBanner = {
  id: string;
  tipo?: string;
  titulo: string;
  mensagem?: string | null;
  link?: string | null;
  bgImg?: string | null;
  bgColor?: string | null;
  visual?: BannerVisual | null;
  order?: number | null;
  isActive?: boolean;
};

export function getTenantBanners(tenantSlug: string) {
  return apiFetch<PublicHomeBanner[]>(`/api/v1/tenants/${tenantSlug}/banners`);
}

export function getAdminTenantBanners(tenantSlug: string) {
  return apiFetch<PublicHomeBanner[]>(`/api/v1/admin/tenants/${tenantSlug}/banners`);
}

export type UpsertBannerRequest = Omit<PublicHomeBanner, "id">;

export function createTenantBanner(tenantSlug: string, input: UpsertBannerRequest) {
  return apiFetch<PublicHomeBanner>(`/api/v1/admin/tenants/${tenantSlug}/banners`, { method: "POST", body: JSON.stringify(input) });
}

export function updateTenantBanner(tenantSlug: string, bannerId: string, input: Partial<UpsertBannerRequest>) {
  return apiFetch<PublicHomeBanner>(`/api/v1/admin/tenants/${tenantSlug}/banners/${bannerId}`, { method: "PUT", body: JSON.stringify(input) });
}

export function deleteTenantBanner(tenantSlug: string, bannerId: string) {
  return apiFetch<void>(`/api/v1/admin/tenants/${tenantSlug}/banners/${bannerId}`, { method: "DELETE" });
}

export async function reorderTenantBanners(tenantSlug: string, reordered: PublicHomeBanner[]) {
  if (freemiumEnabled || (launchMode && integratedParishContent.highlights && integratedTenant === tenantSlug)) {
    await apiFetch<PublicHomeBanner[]>(`/api/v1/admin/tenants/${tenantSlug}/banners/order`, {
      method: "PUT",
      body: JSON.stringify({ ids: reordered.map(banner => banner.id) }),
    });
    return;
  }

  await Promise.all(reordered.map(({ id, ...banner }, position) =>
    (banner.order ?? 0) === position ? undefined : updateTenantBanner(tenantSlug, id, { ...banner, order: position })));
}
