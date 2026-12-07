import { useEffect, useState } from "react";
import { z } from "zod";
import { apiFetch } from "../../shared/api/http";
import { freemiumEnabled } from "../../shared/launchMode";
import { commercialPlans } from "./commercialCatalog";

const count = z.number().int().nonnegative();
const offer = z.object({
  monthly: count, annual: count,
  limits: z.object({ channels: count.nullable(), events: count.nullable(), churches: count.nullable(), highlights: count }),
});
const schema = z.object({
  currency: z.literal("BRL"),
  cycles: z.tuple([z.literal("monthly"), z.literal("annual")]),
  plans: z.object({
    free: offer.extend({ monthly: z.literal(0), annual: z.literal(0), availability: z.enum(["self_service", "interest"]) }),
    basic: offer, premium: offer, pro: offer,
  }),
  freeSignup: z.object({
    version: z.string().min(1), url: z.url({ protocol: /^https$/ }),
    privacyVersion: z.string().min(1), privacyUrl: z.url({ protocol: /^https$/ }),
  }).nullable(),
});

export async function getCommercialCatalog(signal?: AbortSignal) {
  return schema.parse(await apiFetch<unknown>("/api/v1/commercial/catalog", { signal }));
}

export function useCommercialCatalog() {
  const [catalog, setCatalog] = useState<z.output<typeof schema>>();
  useEffect(() => {
    if (!freemiumEnabled) return;
    const abort = new AbortController();
    void getCommercialCatalog(abort.signal).then(setCatalog).catch(() => undefined);
    return () => abort.abort();
  }, []);
  return {
    plans: catalog ? commercialPlans.map(plan => ({ ...plan, ...catalog.plans[plan.id] })) : commercialPlans,
    freeSignup: catalog?.plans.free.availability === "self_service" ? catalog.freeSignup : undefined,
  };
}
