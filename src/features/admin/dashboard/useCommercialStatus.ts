import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../../shared/api/http";
import { freemiumEnabled } from "../../../shared/launchMode";

type Resource = "channels" | "churches" | "events" | "highlights";
export type CommercialStatus = {
  plan: string;
  published: boolean;
  suspended?: boolean;
  /** false while the owner has not confirmed the e-mail; publishing requires it. */
  emailVerified?: boolean;
  setup?: { hasMatriz: boolean; hasEvent: boolean; hasChannel: boolean };
  usage: Record<Resource, number>;
  limits: Record<Resource, number | null>;
};

export function useCommercialStatus(slug: string) {
  return useQuery({
    queryKey: ["commercial", slug],
    enabled: freemiumEnabled && Boolean(slug),
    retry: false,
    queryFn: () => apiFetch<CommercialStatus | null>(`/api/v1/admin/tenants/${slug}/commercial`),
  });
}
