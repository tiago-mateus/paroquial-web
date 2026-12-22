import { apiFetch } from "./http";
import { integratedTenant, launchMode } from "../launchMode";

export type PublicLink = {
  id: string;
  title: string;
  url: string;
  /** Texto curto opcional exibido pelos modelos que mostram descrições. */
  description?: string | null;
  /** Links destacados ganham destaque visual nos modelos que o suportam. */
  featured?: boolean;
  /** Imagem opcional do card de um link destacado. */
  imageUrl?: string | null;
  iconKey?: string | null;
  colorKey?: string | null;
  color?: string | null;
  variant?: "default" | "filled" | "pill" | string | null;
  order: number;
  isActive?: boolean;
};

export function getTenantLinks(tenantSlug: string) {
  return apiFetch<PublicLink[]>(`/api/v1/tenants/${tenantSlug}/links`);
}

export type UpsertLinkRequest = Omit<PublicLink, "id">;

export function getAdminTenantLinks(tenantSlug: string) {
  return apiFetch<PublicLink[]>(`/api/v1/admin/tenants/${tenantSlug}/links`);
}

export function createTenantLink(tenantSlug: string, input: UpsertLinkRequest) {
  return apiFetch<PublicLink>(`/api/v1/admin/tenants/${tenantSlug}/links`, { method: "POST", body: JSON.stringify(input) });
}

export function createInitialContact(tenantSlug: string, input: UpsertLinkRequest) {
  return apiFetch<PublicLink>(`/api/v1/admin/tenants/${tenantSlug}/links/initial-contact`, { method: "POST", body: JSON.stringify(input) });
}

export function updateTenantLink(tenantSlug: string, linkId: string, input: UpsertLinkRequest) {
  return apiFetch<PublicLink>(`/api/v1/admin/tenants/${tenantSlug}/links/${linkId}`, { method: "PUT", body: JSON.stringify(input) });
}

export function deleteTenantLink(tenantSlug: string, linkId: string) {
  return apiFetch<void>(`/api/v1/admin/tenants/${tenantSlug}/links/${linkId}`, { method: "DELETE" });
}

export function registerTenantLinkClick(tenantSlug: string, linkId: string, payload: { visitorId?: string; referer?: string }) {
  return apiFetch<void>(`/api/v1/tenants/${tenantSlug}/links/${linkId}/click`, {
    method: "POST",
    body: JSON.stringify(payload),
    keepalive: true,
  });
}

export async function reorderTenantLinks(tenantSlug: string, links: PublicLink[]) {
  if (launchMode && integratedTenant === tenantSlug) {
    await apiFetch<PublicLink[]>(`/api/v1/admin/tenants/${tenantSlug}/links/order`, {
      method: "PUT",
      body: JSON.stringify({ ids: links.map(link => link.id) }),
    });
    return;
  }

  const results = await Promise.allSettled(links.map(({ id, ...link }, order) =>
    link.order === order ? undefined : updateTenantLink(tenantSlug, id, { ...link, order })));
  const failed = results.find(result => result.status === "rejected");
  if (failed) throw failed.reason;
}
