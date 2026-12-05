import { apiFetch } from "./http";

export const publicPages = ["home", "calendar", "churches", "links"] as const;
export type PublicPage = (typeof publicPages)[number];
export const analyticsPeriods = [1, 7, 30, 90] as const;
export type AnalyticsPeriod = (typeof analyticsPeriods)[number];
export type DailyViews = { date: string; views: number };

export type HourlyAnalytics = {
  localDate: string;
  timeZone: string;
  currentHour: number;
  availableFromHour: number | null;
  coverageStartTime: string | null;
  hours: Array<{ hour: number; views: number; clicks: number }>;
};

export type AnalyticsSummary = {
  periodDays: AnalyticsPeriod;
  pageViews: number;
  linkClicks: number;
  viewsByPage: Partial<Record<PublicPage, number>>;
  dailyViews?: DailyViews[];
  hourly?: HourlyAnalytics;
  topLinks: { id: string; title: string; clicks: number }[];
};

export function registerPageView(tenant: string, page: PublicPage) {
  return apiFetch<void>(`/api/v1/tenants/${encodeURIComponent(tenant)}/analytics/views`, {
    method: "POST",
    body: JSON.stringify({ page }),
    keepalive: true,
  });
}

export async function getTenantAnalytics(tenant: string, periodDays: AnalyticsPeriod, signal?: AbortSignal) {
  const summary = await apiFetch<AnalyticsSummary>(`/api/v1/admin/tenants/${encodeURIComponent(tenant)}/analytics?periodDays=${periodDays}`, { signal });
  if (summary.periodDays !== periodDays) throw new Error("Período de acessos indisponível.");
  return summary;
}
