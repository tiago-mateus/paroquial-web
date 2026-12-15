import { matchPath } from "react-router-dom";

const publicParishSegments = { community: "comunidade", home: "inicio", calendar: "calendario", churches: "igrejas", links: "links" } as const;
export type PublicParishPage = keyof typeof publicParishSegments;
export const publicParishPages = Object.keys(publicParishSegments) as PublicParishPage[];

/** The page served at the parish root address (/{identificador}), the one shared in the Instagram bio. */
const rootPage: PublicParishPage = "links";

export function publicParishPath(page: PublicParishPage, tenantSlug: string) {
  const slug = encodeURIComponent(tenantSlug);
  return page === rootPage ? `/${slug}` : `/${publicParishSegments[page]}/${slug}`;
}

/** Public address of the parish, to show or share as "the site". */
export function publicParishRootPath(tenantSlug: string) {
  return publicParishPath(rootPage, tenantSlug);
}

export function publicParishPattern(page: PublicParishPage) {
  return page === rootPage ? "/:tenantSlug" : `/${publicParishSegments[page]}/:tenantSlug`;
}

/** Older addresses that redirect to the current one, keeping query string and fragment. */
export function legacyParishPatterns(page: PublicParishPage) {
  const patterns = [`/:tenantSlug/${publicParishSegments[page]}`];
  // /links/{identificador} was the public address before the links page became the root.
  if (page === rootPage) patterns.push(`/${publicParishSegments[page]}/:tenantSlug`);
  return patterns;
}

export function matchPublicParishPage(pathname: string) {
  return publicParishPages.find(page => matchPath(publicParishPattern(page), pathname));
}
