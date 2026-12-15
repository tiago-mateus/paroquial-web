import { http, HttpResponse } from "msw";
import type { Intention } from "../../features/community/community";
import { findTenantBySlug } from "../data";
import { baseUrl, createMockId, tenantNotFound } from "../utils";

// In-memory preview for the demo parish. Real tenants use the Nest API.
const walls = new Map<string, Intention[]>();
const handler = async ({ request }: { request: Request }) => {
  const url = new URL(request.url);
  const admin = url.pathname.startsWith("/api/v1/admin/");
  const [slug, , resource, id, action] = url.pathname.split("/tenants/")[1].split("/");
  const tenant = findTenantBySlug(slug);
  const unavailable = () => HttpResponse.json(tenantNotFound(), { status: 404 });
  if (!tenant || (!admin && !tenant.communityEnabled)) return unavailable();
  const items = walls.get(tenant.id) ?? [];
  walls.set(tenant.id, items);
  if (resource === "settings" && admin) {
    tenant.communityEnabled = ((await request.json()) as { communityEnabled: boolean }).communityEnabled;
    return HttpResponse.json({ communityEnabled: tenant.communityEnabled });
  }
  if (resource === "summary" && admin)
    return HttpResponse.json({
      communityEnabled: !!tenant.communityEnabled,
      intentions: items.length,
      unanswered: items.filter((i) => !i.prayers && i.state === "published").length,
      reports: items.filter((i) => i.reasons?.length).length,
      prayers: items.reduce((total, i) => total + i.prayers, 0),
    });
  if (request.method === "GET") {
    const filter = url.searchParams.get("filter");
    const visible = items.filter((i) =>
      admin && filter === "reported"
        ? i.reasons?.length
        : admin && filter === "removed"
          ? i.state === "removed"
          : i.state === "published" && (filter !== "unanswered" || !i.prayers),
    );
    return HttpResponse.json({ items: visible, next: null });
  }
  if (!id && !admin) {
    const { name, content } = (await request.json()) as Intention;
    items.unshift({
      id: createMockId(),
      name,
      content,
      createdAt: new Date().toISOString(),
      mine: true,
      prayers: 0,
      state: "published",
    });
    return HttpResponse.json({ id: items[0].id });
  }
  const item = items.find((i) => i.id === id);
  if (!item) return unavailable();
  if (admin) {
    item.state = ((await request.json()) as { action: string }).action === "remove" ? "removed" : "published";
    item.reasons = [];
  } else if (action === "pray" && !item.prayed) {
    item.prayed = true;
    item.prayers++;
  } else if (action === "report") {
    item.reported = true;
    item.reasons = [((await request.json()) as { reason: string }).reason];
  } else if (request.method === "DELETE" && item.mine) items.splice(items.indexOf(item), 1);
  return HttpResponse.json({ ok: true });
};

export const communityHandlers = [
  http.all(baseUrl + "/api/v1/admin/tenants/:tenantSlug/community/*", handler),
  http.all(baseUrl + "/api/v1/tenants/:tenantSlug/community/*", handler),
];
