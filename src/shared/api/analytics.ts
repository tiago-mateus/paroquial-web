import { apiFetch } from "./http";

export const publicPages = ["home", "calendar", "churches", "links"] as const;
export type PublicPage = (typeof publicPages)[number];

export type AnalyticsSummary = {
  periodDays: 30;
  pageViews: number;
  linkClicks: number;
  viewsByPage: Partial<Record<PublicPage, number>>;
  topLinks: { id: string; title: string; clicks: number }[];
};

export function registerPageView(tenant: string, page: PublicPage) {
  return apiFetch<void>(`/api/v1/tenants/${encodeURIComponent(tenant)}/analytics/views`, {
    method: "POST",
    body: JSON.stringify({ page }),
    keepalive: true,
  });
}

export function getTenantAnalytics(tenant: string) {
  return apiFetch<AnalyticsSummary>(`/api/v1/admin/tenants/${encodeURIComponent(tenant)}/analytics`);
}
