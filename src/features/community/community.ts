import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/http";

export type Intention = {
  id: string;
  name: string | null;
  content: string;
  createdAt: string;
  prayers: number;
  forMass?: boolean;
  isPublic?: boolean;
  massDate?: string | null;
  massTime?: string | null;
  mine?: boolean;
  prayed?: boolean;
  reported?: boolean;
  reasons?: string[];
  state?: "published" | "removed" | "hidden";
};
export type Summary = {
  communityEnabled: boolean;
  intentions: number;
  prayers: number;
  reports: number;
  unanswered: number;
  mass?: number;
  private?: number;
};

const temporaryKeys = new Map<string, string>();
function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(
    bytes,
    (byte, index) => ([4, 6, 8, 10].includes(index) ? "-" : "") + byte.toString(16).padStart(2, "0"),
  ).join("");
}

function browserKey(tenantId: string) {
  const name = "community:" + tenantId;
  let key = temporaryKeys.get(name);
  try {
    key = localStorage.getItem(name) || key;
    if (!key) {
      key = newKey();
      localStorage.setItem(name, key);
    }
  } catch {
    key ??= newKey();
    temporaryKeys.set(name, key);
  }
  return key;
}

export function community<T>(
  slug: string,
  admin: boolean,
  path: string,
  method = "GET",
  body?: unknown,
  tenantId = slug,
) {
  return apiFetch<T>(
    "/api/v1/" + (admin ? "admin/" : "") + "tenants/" + encodeURIComponent(slug) + "/community/" + path,
    {
      method,
      headers: admin ? {} : { "X-Community-Key": browserKey(tenantId) },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
}

export function useIntentions(slug: string, admin: boolean, filter: string, tenantId?: string) {
  return useInfiniteQuery({
    queryKey: ["community", slug, admin, filter],
    initialPageParam: "",
    queryFn: ({ pageParam }) =>
      community<{ items: Intention[]; next: string | null }>(
        slug,
        admin,
        "intentions?filter=" + filter + (pageParam ? "&before=" + encodeURIComponent(pageParam) : ""),
        "GET",
        undefined,
        tenantId,
      ),
    getNextPageParam: (page) => page.next,
    staleTime: 0,
    retry: false,
    refetchInterval: 60000,
  });
}

export function failure(error: unknown) {
  if (error && typeof error === "object" && "code" in error && "message" in error) {
    return error.code === "VALIDATION_ERROR"
      ? "Confira os campos e retire links ou marcações."
      : String(error.message);
  }
  return "Não foi possível concluir. Verifique sua conexão e tente novamente.";
}
