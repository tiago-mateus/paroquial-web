import { matchPath } from "react-router-dom";

const publicParishSegments = { home: "inicio", calendar: "calendario", churches: "igrejas", links: "links" } as const;
export type PublicParishPage = keyof typeof publicParishSegments;
export const publicParishPages = Object.keys(publicParishSegments) as PublicParishPage[];

export function publicParishPath(page: PublicParishPage, tenantSlug: string) {
  return page === "home" ? `/${encodeURIComponent(tenantSlug)}` : `/${publicParishSegments[page]}/${encodeURIComponent(tenantSlug)}`;
}

export function publicParishPattern(page: PublicParishPage) {
  return page === "home" ? "/:tenantSlug" : `/${publicParishSegments[page]}/:tenantSlug`;
}

export function legacyParishPattern(page: PublicParishPage) {
  return page === "home" ? "/inicio/:tenantSlug" : `/:tenantSlug/${publicParishSegments[page]}`;
}

export function matchPublicParishPage(pathname: string) {
  return publicParishPages.find(page => matchPath(publicParishPattern(page), pathname));
}
