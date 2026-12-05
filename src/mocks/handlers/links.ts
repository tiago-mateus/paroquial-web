import { delay, http, HttpResponse } from "msw";
import { publicLinks } from "../data/links";
import { baseUrl, createMockId, tenantNotFound } from "../utils";
import { tenantExists } from "../data";
import { analyticsPeriods, publicPages, type AnalyticsSummary, type PublicPage } from "../../shared/api/analytics";
import { PARISH_TIME_ZONE, shiftDateKey, wallClockNow, wallDateKey } from "../../shared/lib/parishTime";
import type { UpsertLinkRequest } from "../../shared/api/links";

function publicLink(link: (typeof publicLinks)[number]) {
  return { ...link, tenantSlug: undefined };
}

type DailyCounts = Map<string, Map<string, number>>;
const pageCounts = new Map<string, DailyCounts>();
const clickCounts = new Map<string, DailyCounts>();
const hourlyPageCounts = new Map<string, DailyCounts>();
const hourlyClickCounts = new Map<string, DailyCounts>();
const demoHourKey = (day: string, hour: number) => day + ":" + hour;

function increment(store: Map<string, DailyCounts>, tenant: string, key: string, day: string) {
  const byDay = store.get(tenant) ?? new Map();
  const daily = byDay.get(day) ?? new Map<string, number>();
  daily.set(key, (daily.get(key) ?? 0) + 1);
  byDay.set(day, daily);
  store.set(tenant, byDay);
}

function countPeriod(store: Map<string, DailyCounts>, tenant: string, key: string, days: string[]) {
  const counts = store.get(tenant);
  return days.reduce((sum, day) => sum + (counts?.get(day)?.get(key) ?? 0), 0);
}

export const linkHandlers = [
  http.post(`${baseUrl}/api/v1/tenants/:tenantSlug/analytics/views`, async ({ params, request }) => {
    const tenant = String(params.tenantSlug);
    if (!tenantExists(tenant)) return HttpResponse.json(tenantNotFound(), { status: 404 });
    const { page } = await request.json() as { page?: PublicPage };
    if (!page || !publicPages.includes(page)) return HttpResponse.json({ code: "INVALID_PAGE" }, { status: 422 });
    const now = wallClockNow(new Date());
    const day = wallDateKey(now);
    increment(pageCounts, tenant, page, day);
    increment(hourlyPageCounts, tenant, page, demoHourKey(day, new Date(now).getUTCHours()));
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/analytics`, ({ params, request }) => {
    const tenant = String(params.tenantSlug);
    if (!tenantExists(tenant)) return HttpResponse.json(tenantNotFound(), { status: 404 });
    const periods = new URL(request.url).searchParams.getAll("periodDays");
    const periodDays = analyticsPeriods.find(days => String(days) === (periods[0] ?? "30"));
    if (!periodDays || periods.length > 1) return HttpResponse.json({ code: "VALIDATION_ERROR" }, { status: 422 });
    const now = wallClockNow(new Date());
    const today = wallDateKey(now);
    const days = Array.from({ length: periodDays }, (_, index) => shiftDateKey(today, index - periodDays + 1));
    const viewsByPage = Object.fromEntries(publicPages.map(page => [page, countPeriod(pageCounts, tenant, page, days)]));
    const links = publicLinks.filter(link => link.tenantSlug === tenant)
      .map(({ id, title }) => ({ id, title, clicks: countPeriod(clickCounts, tenant, id, days) }))
      .filter(link => link.clicks > 0)
      .sort((a, b) => b.clicks - a.clicks || a.id.localeCompare(b.id));
    return HttpResponse.json<AnalyticsSummary>({
      periodDays,
      pageViews: Object.values(viewsByPage).reduce((sum, value) => sum + value, 0),
      viewsByPage,
      dailyViews: days.map(date => ({ date, views: [...(pageCounts.get(tenant)?.get(date)?.values() ?? [])].reduce((sum, count) => sum + count, 0) })),
      linkClicks: links.reduce((sum, link) => sum + link.clicks, 0),
      topLinks: links.slice(0, 3),
      ...(periodDays === 1 && { hourly: {
        localDate: today, timeZone: PARISH_TIME_ZONE, currentHour: new Date(now).getUTCHours(),
        availableFromHour: 0, coverageStartTime: null,
        hours: Array.from({ length: 24 }, (_, hour) => {
          const key = demoHourKey(today, hour);
          return {
            hour,
            views: publicPages.reduce((total, page) => total + countPeriod(hourlyPageCounts, tenant, page, [key]), 0),
            clicks: links.reduce((total, link) => total + countPeriod(hourlyClickCounts, tenant, link.id, [key]), 0),
          };
        }),
      } }),
    });
  }),

  http.get(`${baseUrl}/api/v1/tenants/:tenantSlug/links`, async ({ params }) => {
    if (import.meta.env.MODE !== "test") await delay(250);
    const tenantSlug = String(params.tenantSlug);
    if (tenantSlug === "erro-links") return HttpResponse.json({ code: "LINKS_LOAD_ERROR", message: "Erro ao carregar links." }, { status: 500 });
    if (!tenantExists(tenantSlug) && tenantSlug !== "sem-links") return HttpResponse.json(tenantNotFound(), { status: 404 });

    const result = publicLinks
      .filter((link) => link.tenantSlug === tenantSlug && link.isActive !== false)
      .sort((first, second) => first.order - second.order)
      .map(publicLink);
    return HttpResponse.json(result);
  }),

  http.get(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/links`, async ({ params }) => {
    if (import.meta.env.MODE !== "test") await delay(250);
    const tenantSlug = String(params.tenantSlug);
    if (!tenantExists(tenantSlug)) return HttpResponse.json(tenantNotFound(), { status: 404 });
    return HttpResponse.json(publicLinks.filter((link) => link.tenantSlug === tenantSlug).sort((a, b) => a.order - b.order).map(publicLink));
  }),

  http.post(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/links`, async ({ params, request }) => {
    if (import.meta.env.MODE !== "test") await delay(250);
    const tenantSlug = String(params.tenantSlug);
    const input = await request.json() as UpsertLinkRequest;
    const link = { ...input, id: createMockId(), tenantSlug };
    publicLinks.push(link);
    return HttpResponse.json(publicLink(link), { status: 201 });
  }),

  http.put(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/links/:linkId`, async ({ params, request }) => {
    if (import.meta.env.MODE !== "test") await delay(250);
    const link = publicLinks.find((item) => item.tenantSlug === String(params.tenantSlug) && item.id === String(params.linkId));
    if (!link) return HttpResponse.json({ code: "LINK_NOT_FOUND", message: "Canal não encontrado." }, { status: 404 });
    Object.assign(link, await request.json() as UpsertLinkRequest);
    return HttpResponse.json(publicLink(link));
  }),

  http.delete(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/links/:linkId`, async ({ params }) => {
    if (import.meta.env.MODE !== "test") await delay(180);
    const index = publicLinks.findIndex((item) => item.tenantSlug === String(params.tenantSlug) && item.id === String(params.linkId));
    if (index < 0) return HttpResponse.json({ code: "LINK_NOT_FOUND", message: "Canal não encontrado." }, { status: 404 });
    publicLinks.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${baseUrl}/api/v1/tenants/:tenantSlug/links/:linkId/click`, async ({ params }) => {
    if (import.meta.env.MODE !== "test") await delay(30);
    const tenant = String(params.tenantSlug);
    const link = publicLinks.find(item => item.id === String(params.linkId) && item.tenantSlug === tenant && item.isActive !== false);
    if (!link) return HttpResponse.json({ code: "LINK_NOT_FOUND" }, { status: 404 });
    const now = wallClockNow(new Date());
    const day = wallDateKey(now);
    increment(clickCounts, tenant, link.id, day);
    increment(hourlyClickCounts, tenant, link.id, demoHourKey(day, new Date(now).getUTCHours()));
    return new HttpResponse(null, { status: 204 });
  }),
];
