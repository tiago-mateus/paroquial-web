import { matchPath } from "react-router-dom";

/** Segment after /{identificador}. The home page has none: it is served at the parish root. */
const publicParishSegments = { community: "comunidade", home: "", calendar: "agenda", churches: "igrejas", links: "links" } as const;
export type PublicParishPage = keyof typeof publicParishSegments;
export const publicParishPages = Object.keys(publicParishSegments) as PublicParishPage[];

/** Segments of the previous scheme, /{segmento}/{identificador}, kept only to redirect shared addresses. */
const legacyParishSegments = { community: "comunidade", home: "inicio", calendar: "calendario", churches: "igrejas", links: "links" } as const;

export function publicParishPath(page: PublicParishPage, tenantSlug: string) {
  const slug = encodeURIComponent(tenantSlug);
  const segment = publicParishSegments[page];
  return segment ? `/${slug}/${segment}` : `/${slug}`;
}

/** Internal navigation can remove the query string while the preview stays open. */
export function isParishPreview(search = window.location.search) {
  return new URLSearchParams(search).get("previa") === "painel" ||
    Boolean(window.frameElement?.hasAttribute("data-parish-preview"));
}

/** Public address of the parish, to show or share as "the site". */
export function publicParishRootPath(tenantSlug: string) {
  return publicParishPath("home", tenantSlug);
}

export function publicParishPattern(page: PublicParishPage) {
  const segment = publicParishSegments[page];
  return segment ? `/:tenantSlug/${segment}` : "/:tenantSlug";
}

/** Older addresses that redirect to the current one, keeping query string and fragment. */
export function legacyParishPatterns(page: PublicParishPage) {
  const old = legacyParishSegments[page];
  const patterns = [`/${old}/:tenantSlug`];
  // /{identificador}/calendario and /{identificador}/inicio also existed before; the other segments did not change.
  if (publicParishPattern(page) !== `/:tenantSlug/${old}`) patterns.push(`/:tenantSlug/${old}`);
  return patterns;
}

export function matchPublicParishPage(pathname: string) {
  return publicParishPages.find(page => matchPath(publicParishPattern(page), pathname));
}

/** Public registration form: /{identificador}/formularios/{formulario}. */
export const publicFormPattern = "/:tenantSlug/formularios/:formSlug";
export const legacyPublicFormPattern = "/formularios/:tenantSlug/:formSlug";

export function publicFormPath(tenantSlug: string, formSlug: string) {
  return `/${encodeURIComponent(tenantSlug)}/formularios/${encodeURIComponent(formSlug)}`;
}
