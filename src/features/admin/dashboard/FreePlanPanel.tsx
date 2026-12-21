import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Copy, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../../shared/api/http";
import { trackProductEvent } from "../../../shared/lib/productAnalytics";
import { buttonClasses } from "../../../shared/styles/controls";
import { ActivationGuide, type SetupProps } from "./ActivationGuide";
import { PlanDiscovery } from "./PlanDiscovery";
import { milestone, remember, setupTasks } from "./activation";
import { ContextualUpsellCard, type UpsellResource } from "../../subscription/UpsellNotice";
import type { CommercialStatus } from "./useCommercialStatus";

type Resource = keyof CommercialStatus["usage"];

const labels: Record<Resource, string> = {
  churches: "Igrejas",
  events: "Eventos neste mês",
  channels: "Canais oficiais",
  highlights: "Destaques",
};

export function FreePlanPanel(props: SetupProps) {
  const { slug, data, minimized, onMinimize, onCelebrate, celebrate, name = "Sua paróquia" } = props;
  const client = useQueryClient();
  const [copied, setCopied] = useState(false);
  const publish = useMutation({
    mutationFn: () => apiFetch<void>(`/api/v1/admin/tenants/${slug}/commercial/publish`, { method: "POST" }),
    onSuccess: async () => {
      trackProductEvent("parish_published", { plan: data?.plan });
      onCelebrate?.(true);
      remember(slug, "onboarding-dismissed", false);
      const key = ["commercial", slug];
      client.setQueryData<CommercialStatus>(key, old => old ? { ...old, published: true } : old);
      await client.invalidateQueries({ queryKey: key });
    },
  });

  const tasks = data ? setupTasks(slug, data, props) : [];
  const ready = tasks.length > 0 && tasks.every(task => task.done);
  useEffect(() => {
    if (data?.published && ready) milestone(slug, "onboarding_completed", data.plan);
  }, [slug, data?.published, data?.plan, ready]);

  if (!data) return null;
  if (data.suspended) return <p role="status" className="rounded-xl bg-surface p-4">Publicação suspensa. Fale com a equipe do Paroquial para solicitar a revisão.</p>;
  const planLabel = data.plan === "free" ? "Plano Gratuito" : data.plan === "premium" ? "Plano Essencial" : data.plan === "pro" ? "Plano Pro" : "Sua paróquia";
  const publicPath = "/" + slug;
  const publicUrl = new URL(publicPath, window.location.origin).href;

  function toggle(next: boolean) {
    remember(slug, "onboarding-dismissed", next);
    onMinimize?.(next);
    trackProductEvent(next ? "onboarding_dismissed" : "onboarding_resumed", { plan: data?.plan });
  }
  if (!data.published) {
    if (minimized) return <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2">
      <span className="text-sm text-muted">{planLabel} · Site em preparação</span>
      <button type="button" className={buttonClasses.ghost.md} onClick={() => toggle(false)}><ChevronDown size={16}/>Retomar primeiros passos</button>
    </div>;
    return <ActivationGuide {...props} data={data} planLabel={planLabel} onMinimize={toggle}
      publish={() => publish.mutate()} pending={publish.isPending} failed={publish.isError}/>;
  }

  const nearOrAtLimitResource = (Object.keys(labels) as Resource[]).find(resource => {
    const limit = data.limits[resource];
    return limit !== null && limit > 0 && data.usage[resource] / limit >= 0.8;
  });

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(publicPath, window.location.origin).href);
      trackProductEvent("parish_shared", { channel: "copy" });
      setCopied(true); toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Abra a página pública para copiar o endereço.");
    }
  }

  const sharing = data.published ? (
    <div className="flex flex-wrap items-center gap-2">
      <a className={buttonClasses.primary.sm} target="_blank" rel="noopener noreferrer"
        href={`https://wa.me/?text=${encodeURIComponent(`Confira os horários e contatos de ${name}: ${new URL(publicPath, window.location.origin).href}`)}`}
        onClick={() => trackProductEvent("parish_shared", { channel: "whatsapp" })}>
        Compartilhar no WhatsApp<span className="sr-only"> (abre em nova aba)</span>
      </a>
      <Link className={buttonClasses.secondary.sm} to={publicPath}>
        <ExternalLink size={15} aria-hidden="true" /> Abrir site
      </Link>
      <button className={buttonClasses.ghost.sm} type="button" onClick={() => void copyLink()}>
        <Copy size={15} aria-hidden="true" /> {copied ? "Copiado" : "Copiar link"}
      </button>
    </div>
  ) : null;

  return <>
    <section className="rounded-2xl border border-line bg-surface p-5">
      {celebrate && <div role="status" className="mb-4">
        <h2 className="m-0 flex items-center gap-2 font-display text-2xl"><Check className="text-primary"/>Sua paróquia está no ar!</h2>
        <p className="my-2 break-all text-sm text-muted">{publicUrl}</p>
        <p className="text-sm">Compartilhe o link nos grupos da comunidade e na bio do Instagram.</p>
      </div>}
      {sharing}
      {celebrate && <button type="button" className={buttonClasses.ghost.md} onClick={() => onCelebrate?.(false)}>Voltar ao painel</button>}
      {data.plan === "free" && <>
        <dl className="mb-0 mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {(Object.keys(labels) as Resource[]).map((resource) => {
            const limit = data.limits[resource];
            const used = data.usage[resource];
            const ratio = limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
            const nearLimit = limit !== null && limit > 0 && used / limit >= 0.8;
            const atLimit = limit !== null && limit > 0 && used >= limit;
            return (
              <div key={resource} className="rounded-xl bg-canvas px-3 py-2.5">
                <dt className="text-xs font-medium text-muted">{labels[resource]}</dt>
                <dd className="m-0 mt-0.5 text-sm font-semibold tabular-nums text-ink">
                  {limit === 0 ? "Fora do plano" : limit === null ? `${used}` : `${used} de ${limit}`}
                </dd>
                {limit && limit > 0 ? (
                  <div aria-hidden="true" className="mt-1.5 h-1 overflow-hidden rounded-full bg-line/70">
                    <div
                      className={`h-full rounded-full ${atLimit ? "bg-danger" : nearLimit ? "bg-warning" : "bg-primary"}`}
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </dl>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-2 text-sm font-semibold text-primary">
        <Link className="inline-flex min-h-10 items-center hover:underline" to={publicPath + "/admin/paroquia/igrejas"}>
          {data.usage.churches > 0 ? "Gerenciar Matriz" : "Cadastrar a Matriz"}
        </Link>
        <Link className="inline-flex min-h-10 items-center hover:underline" to={publicPath + "/admin/paroquia/dados"}>Completar dados</Link>
        <Link className="inline-flex min-h-10 items-center hover:underline" to={publicPath + "/admin/calendario?action=new"}>Adicionar evento</Link>
        <Link className="inline-flex min-h-10 items-center hover:underline" to={publicPath + "/admin/site/canais"}>Adicionar canal</Link>
      </div>
      {nearOrAtLimitResource ? (
        <div className="mt-4">
          <ContextualUpsellCard
            compact
            resource={nearOrAtLimitResource as UpsellResource}
            slug={slug}
            currentUsage={data.usage[nearOrAtLimitResource]}
            limit={data.limits[nearOrAtLimitResource]}
          />
        </div>
      ) : null}

      </>}
    </section>
    <PlanDiscovery key={data.plan} slug={slug} data={data} name={name}/>
  </>;
}
