/// <reference types="node" />
import process from "node:process";
import { parishApiRoutes } from "./src/shared/api/parishApiRoutes";

const slug = process.env.VITE_PAROQUIAL_API_TENANT?.trim();
const apiOrigin = process.env.PAROQUIAL_API_ORIGIN?.trim();
const freemiumEnabled = process.env.VITE_FREEMIUM_ENABLED === "true";
const liturgyOrigin = apiOrigin && URL.canParse(apiOrigin) ? new URL(apiOrigin) : undefined;
if (apiOrigin && (!liturgyOrigin || liturgyOrigin.protocol !== "https:" ||
    (apiOrigin !== liturgyOrigin.origin && apiOrigin !== liturgyOrigin.origin + "/"))) {
  throw new Error("Configure PAROQUIAL_API_ORIGIN com a origem HTTPS da API.");
}
let rewrites: { source: string; destination: string }[] = [];

if (freemiumEnabled) {
  if (!liturgyOrigin) {
    throw new Error("Configure PAROQUIAL_API_ORIGIN para ativar o cadastro gratuito.");
  }
  rewrites = [{ source: "/api/v1/:path*", destination: liturgyOrigin.origin + "/api/v1/:path*" }];
} else if (slug) {
  const routes = parishApiRoutes(slug, {
    churches: process.env.VITE_PAROQUIAL_API_CHURCHES === "true",
    highlights: process.env.VITE_PAROQUIAL_API_HIGHLIGHTS === "true",
    events: process.env.VITE_PAROQUIAL_API_EVENTS === "true",
  });
  const upstream = apiOrigin && URL.canParse(apiOrigin) ? new URL(apiOrigin) : undefined;
  if (!routes.length || !upstream || upstream.protocol !== "https:" ||
      (apiOrigin !== upstream.origin && apiOrigin !== upstream.origin + "/")) {
    throw new Error("Configure VITE_PAROQUIAL_API_TENANT com um slug válido e PAROQUIAL_API_ORIGIN com a origem HTTPS da API.");
  }
  rewrites = [...new Set(routes.map(route => route.path))].map(source => ({
    source: source.replace(`/tenants/${slug}`, "/tenants/:tenantSlug"),
    destination: upstream.origin + source.replace(`/tenants/${slug}`, "/tenants/:tenantSlug"),
  }));
}

export const config = {
  headers: ["/comunidade/:tenantSlug", "/:tenantSlug/comunidade", "/login", "/gestao", "/:tenantSlug/admin", "/:tenantSlug/admin/:path*", "/assinar/gratuito"].map(source => ({
    source,
    headers: [
      ...(source === "/assinar/gratuito" ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
      ...(["/login", "/assinar/gratuito"].includes(source) ? [
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ] : []),
    ],
  })),
  rewrites: [...rewrites, ...(!freemiumEnabled && liturgyOrigin ? [{ source: "/api/v1/liturgy/today", destination: liturgyOrigin.origin + "/api/v1/liturgy/today" }] : []), { source: "/((?!api/|assets/|robots\\.txt$|sitemap\\.xml$|favicon\\.(?:svg|ico)$|favicon-\\d+x\\d+\\.png$|apple-touch-icon\\.png$).*)", destination: "/index.html" }],
};
