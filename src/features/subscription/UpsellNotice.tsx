import { ArrowUpRight, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { buttonClasses } from "../../shared/styles/controls";
import { commercialPlans, commercialPrice, commercialRequestPath, type CommercialPlan } from "../marketing/commercialCatalog";

export type UpsellResource = "churches" | "events" | "channels" | "highlights" | "templates";

const resourceCopy: Record<UpsellResource, { title: string; benefit: string; minimumPlan: CommercialPlan["id"] }> = {
  churches: {
    title: "Organize todas as capelas e comunidades",
    benefit: "Reúna a Matriz e as capelas da sua paróquia em um único endereço com horários próprios.",
    minimumPlan: "premium",
  },
  events: {
    title: "Amplie a capacidade da agenda paroquial",
    benefit: "Cadastre missas, pastorais, novenas e eventos sem se preocupar com o limite mensal.",
    minimumPlan: "premium",
  },
  channels: {
    title: "Reúna todos os canais oficiais da paróquia",
    benefit: "Adicione WhatsApp das pastorais, redes sociais, dízimo e transmissões sem limites.",
    minimumPlan: "premium",
  },
  highlights: {
    title: "Destaque campanhas e festas da comunidade",
    benefit: "Divulgue eventos especiais, arrecadações e avisos importantes logo no topo do site.",
    minimumPlan: "premium",
  },
  templates: {
    title: "Personalize com modelos exclusivos",
    benefit: "Escolha entre seis estilos visuais para deixar o site com a identidade da sua paróquia.",
    minimumPlan: "premium",
  },
};

function getMinimumPlan(planId: CommercialPlan["id"]): CommercialPlan {
  return commercialPlans.find((plan) => plan.id === planId) ?? commercialPlans[1];
}

export function ContextualUpsellCard({
  resource,
  slug,
  currentUsage,
  limit,
  compact = false,
}: {
  resource: UpsellResource;
  slug?: string;
  currentUsage?: number;
  limit?: number | null;
  compact?: boolean;
}) {
  const copy = resourceCopy[resource];
  const plan = getMinimumPlan(copy.minimumPlan);
  const price = commercialPrice(plan, "monthly");
  const trackedRef = useRef(false);

  useEffect(() => {
    if (trackedRef.current) return;
    trackedRef.current = true;
    trackProductEvent("upgrade_offer_viewed", {
      resource,
      minimumPlan: plan.id,
      atLimit: limit !== null && limit !== undefined && currentUsage !== undefined ? currentUsage >= limit : false,
    });
  }, [resource, plan.id, limit, currentUsage]);

  const upgradeHref = slug ? `/${slug}/admin/assinatura` : commercialRequestPath(plan.id, "monthly");
  const compareHref = "/#planos";
  const usageLine =
    typeof currentUsage === "number" && typeof limit === "number" && limit > 0
      ? `Você utilizou ${currentUsage} de ${limit} disponíveis.`
      : null;

  return (
    <aside
      aria-label={copy.title}
      className={`rounded-2xl border border-primary/20 bg-selection/45 ${compact ? "p-3.5" : "p-4 sm:p-5"}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="m-0 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Sparkles size={14} aria-hidden="true" className="shrink-0" />
            <span>Plano {plan.name}</span>
          </p>
          <h3 className={`m-0 mt-0.5 font-display font-medium leading-snug text-ink ${compact ? "text-base" : "text-lg"}`}>
            {copy.title}
          </h3>
          <p className={`mb-0 mt-1 text-sm leading-5 text-muted ${compact ? "line-clamp-2" : ""}`}>
            {usageLine ? <strong className="font-semibold text-ink">{usageLine} </strong> : null}
            {copy.benefit}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1.5 sm:items-end">
          <Link
            to={upgradeHref}
            onClick={() => trackProductEvent("upgrade_started", { resource, targetPlan: plan.id })}
            className={`${buttonClasses.primary.sm} w-full sm:w-auto`}
          >
            Conhecer {plan.name} · {price.equivalent}/mês
            <ArrowUpRight size={14} aria-hidden="true" className="shrink-0" />
          </Link>
          <Link
            to={compareHref}
            className="text-center text-xs font-semibold text-primary underline-offset-2 hover:underline sm:text-right"
          >
            Comparar todos os planos
          </Link>
        </div>
      </div>
    </aside>
  );
}
