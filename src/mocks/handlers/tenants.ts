import { delay, http, HttpResponse } from "msw";
import { findTenantBySlug, churches, banners, publicLinks, events, currentUser } from "../data";
import { churchAccessByTenant } from "../data/churches";
import { readDemo, saveDemo } from "../onboardingStore";
import { tenantSlugError } from "../../shared/lib/tenantSlug";
const reservedAddresses = new Map<string, string>();
import { linksPageError } from "../../shared/api/linksPage";
import type { UpdateTenantRequest } from "../../shared/api/tenants";
import { baseUrl, tenantNotFound } from "../utils";

export const tenantHandlers = [
  http.put(`${baseUrl}/api/v1/admin/tenants/:tenantSlug/slug`, async ({ params, request }) => {
    const oldSlug = String(params.tenantSlug);
    const tenant = findTenantBySlug(oldSlug);
    if (!tenant) return HttpResponse.json(tenantNotFound(), { status: 404 });
    const { slug } = await request.json() as { slug: string };
    if (typeof slug !== "string" || tenantSlugError(slug)) return HttpResponse.json({ code: "VALIDATION_ERROR", message: "Identificador inválido." }, { status: 422 });
    const owner = findTenantBySlug(slug);
    if ((owner && owner.id !== tenant.id) || (reservedAddresses.has(slug) && reservedAddresses.get(slug) !== tenant.id)) return HttpResponse.json({ code: "SLUG_TAKEN", message: "Este identificador já está em uso." }, { status: 409 });
    reservedAddresses.set(oldSlug, tenant.id);
    const demo = readDemo();
    if (demo.registration?.parish?.slug === oldSlug) saveDemo({ ...demo, tenantSlug: slug, registration: { ...demo.registration, parish: { ...demo.registration.parish, slug } } });
    tenant.slug = slug;
    for (const records of [churches, banners, publicLinks, events]) for (const item of records) if (item.tenantSlug === oldSlug) item.tenantSlug = slug;
    if (churchAccessByTenant[oldSlug]) { churchAccessByTenant[slug] = churchAccessByTenant[oldSlug]; delete churchAccessByTenant[oldSlug]; }
    for (const item of currentUser.adminTenants) if (item.slug === oldSlug) item.slug = slug;
    return HttpResponse.json(tenant);
  }),
  http.get(`${baseUrl}/api/v1/tenants/:tenantSlug`, async ({ params }) => {
    await delay(250);
    const tenant = findTenantBySlug(String(params.tenantSlug));

    if (!tenant) {
      return HttpResponse.json(tenantNotFound(), { status: 404 });
    }

    return HttpResponse.json(tenant);
  }),

  http.get(`${baseUrl}/api/v1/admin/tenants/:tenantSlug`, async ({ params }) => {
    await delay(250);
    const tenant = findTenantBySlug(String(params.tenantSlug));

    if (!tenant) {
      return HttpResponse.json(tenantNotFound(), { status: 404 });
    }

    return HttpResponse.json(tenant);
  }),

  http.put(`${baseUrl}/api/v1/admin/tenants/:tenantSlug`, async ({ params, request }) => {
    await delay(250);
    const tenant = findTenantBySlug(String(params.tenantSlug));
    if (!tenant) return HttpResponse.json(tenantNotFound(), { status: 404 });
    const input = await request.json() as UpdateTenantRequest;
    const invalid = linksPageError(input.linksPage);
    if (invalid) return HttpResponse.json({ code: "VALIDATION_ERROR", message: invalid }, { status: 422 });
    Object.assign(tenant, input);
    return HttpResponse.json(tenant);
  }),
];
