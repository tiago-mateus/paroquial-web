export function parishApiRoutes(slug: string, { churches = false, highlights = false, events = false } = {}) {
  if (slug.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return [];

  const publicParish = `/api/v1/tenants/${slug}`;
  const adminParish = `/api/v1/admin/tenants/${slug}`;
  const publicLinks = `${publicParish}/links`;
  const adminLinks = `${adminParish}/links`;
  const contentRoutes = (resource: "churches" | "banners", id: "churchId" | "bannerId") => [
    { method: "get", path: `${publicParish}/${resource}` },
    { method: "post", path: `${adminParish}/${resource}` },
    { method: "put", path: `${adminParish}/${resource}/:${id}` },
    { method: "delete", path: `${adminParish}/${resource}/:${id}` },
  ] as const;

  return [
    { method: "get", path: publicParish },
    { method: "get", path: `${publicParish}/community/intentions` },
    { method: "post", path: `${publicParish}/community/intentions` },
    { method: "delete", path: `${publicParish}/community/intentions/:id` },
    { method: "post", path: `${publicParish}/community/intentions/:id/pray` },
    { method: "post", path: `${publicParish}/community/intentions/:id/report` },
    { method: "get", path: `${adminParish}/community/summary` },
    { method: "get", path: `${adminParish}/community/intentions` },
    { method: "patch", path: `${adminParish}/community/intentions/:id` },
    { method: "patch", path: `${adminParish}/community/settings` },
    { method: "post", path: `${publicParish}/analytics/views` },
    { method: "get", path: `${adminParish}/analytics` },
    { method: "put", path: adminParish },
    { method: "put", path: `${adminParish}/slug` },
    { method: "get", path: publicLinks },
    { method: "post", path: `${publicLinks}/:linkId/click` },
    { method: "get", path: adminLinks },
    { method: "post", path: adminLinks },
    { method: "put", path: `${adminLinks}/:linkId` },
    { method: "delete", path: `${adminLinks}/:linkId` },
    ...(churches ? contentRoutes("churches", "churchId") : []),
    ...(events ? [
      { method: "get", path: `${publicParish}/events` } as const,
      { method: "get", path: `${adminParish}/events` } as const,
      { method: "post", path: `${adminParish}/events` } as const,
      { method: "put", path: `${adminParish}/events/:eventId` } as const,
      { method: "delete", path: `${adminParish}/events/:eventId` } as const,
    ] : []),
    ...(highlights ? [
      { method: "get", path: `${adminParish}/banners` } as const,
      { method: "put", path: `${adminParish}/banners/order` } as const,
      ...contentRoutes("banners", "bannerId"),
    ] : []),
  ] as const;
}
