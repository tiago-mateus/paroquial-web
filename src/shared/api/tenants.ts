import { apiFetch } from "./http";
import type { LinksPageConfig } from "./linksPage";

export type HomeHeaderConfig = {
  imageUrl?: string | null;
  imageOpacity?: number | null;
  gradientFrom?: string | null;
  gradientTo?: string | null;
};

export type HomeActionsConfig = {
  confissoes?: {
    label?: string | null;
    subtitle?: string | null;
    href?: string | null;
  } | null;
  secretaria?: {
    label?: string | null;
    subtitle?: string | null;
    href?: string | null;
  } | null;
};

export type ConfessionScheduleItem = {
  dayLabel?: string | null;
  startTime?: string | null;
  endTime?: string | null;
};

export type Tenant = {
  communityEnabled?: boolean;
  /** Ausente em paróquias antigas: nesse caso a página de links mantém o modelo Institucional. */
  linksPage?: LinksPageConfig | null;
  id: string;
  slug: string;
  name: string;
  contato?: string | null;
  telefone?: string | null;
  endereco?: string | null;
  cidade?: string | null;
  estado?: string | null;
  homeHeader?: HomeHeaderConfig | null;
  homeActions?: HomeActionsConfig | null;
  confessionSchedule?: ConfessionScheduleItem[] | null;
};

export function getTenant(tenantSlug: string) {
  return apiFetch<Tenant>(`/api/v1/tenants/${tenantSlug}`);
}

export type UpdateTenantRequest = Pick<Tenant, "name" | "contato" | "telefone" | "endereco" | "cidade" | "estado" | "homeHeader" | "homeActions" | "confessionSchedule" | "linksPage">;

export function updateTenant(tenantSlug: string, input: UpdateTenantRequest) {
  return apiFetch<Tenant>(`/api/v1/admin/tenants/${tenantSlug}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function renameTenant(tenantSlug: string, slug: string) {
  return apiFetch<Tenant>(`/api/v1/admin/tenants/${tenantSlug}/slug`, { method: "PUT", body: JSON.stringify({ slug }) });
}
