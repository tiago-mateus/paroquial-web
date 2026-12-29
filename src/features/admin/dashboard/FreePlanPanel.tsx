import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Copy, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../../shared/api/http";
import { AnimatedCheck } from "../../../shared/components/AnimatedCheck";
import { getProductVisitorId, trackProductEvent } from "../../../shared/lib/productAnalytics";
import { buttonClasses } from "../../../shared/styles/controls";
import { ActivationGuide, type SetupProps } from "./ActivationGuide";
import { PlanDiscovery } from "./PlanDiscovery";
import { milestone, remember, setupTasks } from "./activation";
import { ContextualUpsellCard, type UpsellResource } from "../../subscription/UpsellNotice";
import type { CommercialStatus } from "./useCommercialStatus";
import { FreeOnboardingGuide } from "./FreeOnboardingGuide";
import { clearOnboardingDraft } from "./onboardingDraft";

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
  const publishInFlight = useRef(false);
  const publish = useMutation({
    mutationFn: () => {
      const visitor = getProductVisitorId();
      return apiFetch<void>(`/api/v1/admin/tenants/${slug}/commercial/publish`, {
        method: "POST",
        ...(visitor ? { headers: { "X-Product-Visitor": visitor } } : {}),
      });
    },
    onSuccess: async () => {
      onCelebrate?.(true);
      clearOnboardingDraft(slug);
      remember(slug, "onboarding-dismissed", false);
      const key = ["commercial", slug];
      client.setQueryData<CommercialStatus>(key, old => old ? { ...old, published: true } : old);
      await client.invalidateQueries({ queryKey: key });
    },
    onSettled: () => { publishInFlight.current = false; },
  });

  function publishSite() {
    if (publishInFlight.current) return;
    publishInFlight.current = true;
    publish.mutate();
  }

  const tasks = data ? setupTasks(slug, data, props) : [];
  const ready = tasks.length > 0 && (data?.plan === "free" ? tasks.slice(0, 2) : tasks).every(task => task.done);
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
    if (data.plan === "free") return <FreeOnboardingGuide key={slug} {...props} data={data} onMinimize={toggle}
      publish={publishSite} pending={publish.isPending} failed={publish.isError}/>;
    return <ActivationGuide {...props} data={data} planLabel={planLabel} onMinimize={toggle}
      publish={publishSite} pending={publish.isPending} failed={publish.isError}/>;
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
    <div className={celebrate ? "grid animate-motion-field gap-3 [animation-delay:260ms] sm:grid-cols-2 motion-reduce:animate-none" : "flex flex-wrap items-center gap-2"}>
      <a className={celebrate ? `${buttonClasses.primary.lg} relative overflow-hidden sm:col-span-2` : buttonClasses.primary.sm} target="_blank" rel="noopener noreferrer"
        href={`https://wa.me/?text=${encodeURIComponent(`Nossa paróquia agora tem um site oficial! Acompanhe as informações de ${name} em ${publicUrl}`)}`}
        onClick={() => trackProductEvent("parish_shared", { channel: "whatsapp" })}>
        {celebrate ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/35 to-transparent [animation-delay:700ms] motion-reduce:hidden" />
        ) : null}
        <span className="relative z-10">Compartilhar no WhatsApp<span className="sr-only"> (abre em nova aba)</span></span>
      </a>
      <Link className={celebrate ? buttonClasses.secondary.lg : buttonClasses.secondary.sm} to={publicPath}>
        <ExternalLink size={15} aria-hidden="true" /> Abrir site
      </Link>
      {!celebrate && <button className={buttonClasses.ghost.sm} type="button" onClick={() => void copyLink()}>
        <Copy size={15} aria-hidden="true" /> {copied ? "Copiado" : "Copiar link"}
      </button>}
    </div>
  ) : null;

  return <>
    <section className={celebrate ? "mx-auto grid w-full max-w-xl animate-motion-card gap-5 rounded-2xl border border-line bg-surface p-4 sm:gap-6 sm:p-8 motion-reduce:animate-none" : "rounded-2xl border border-line bg-surface p-5"}>
      {celebrate && <div role="status" className="grid justify-items-center gap-4 text-center">
        <div className="relative grid size-16 animate-check-pop place-items-center rounded-full bg-selection text-primary motion-reduce:animate-none">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 animate-motion-burst rounded-full border-2 border-primary/45 motion-reduce:hidden" />
          <AnimatedCheck size={32} strokeWidth={2.5} delay={120} />
        </div>
        <div><h1 className="m-0 animate-motion-title font-display text-3xl font-medium leading-tight text-primary [animation-delay:80ms] sm:text-4xl motion-reduce:animate-none">Sua paróquia está no ar!</h1>
          <p className="mb-0 mt-3 animate-motion-field text-sm leading-6 text-muted [animation-delay:140ms] motion-reduce:animate-none">Agora os fiéis podem acessar as informações da sua comunidade. Compartilhe o endereço nos canais oficiais da paróquia.</p></div>
        <div className="w-full min-w-0 animate-motion-pill rounded-xl bg-selection/45 p-3 text-left [animation-delay:200ms] sm:p-4 motion-reduce:animate-none">
          <div className="flex items-center justify-between gap-2"><p className="m-0 text-xs font-semibold text-muted">Endereço público</p><button type="button" className={`${buttonClasses.ghost.sm} min-h-11 shrink-0`} onClick={() => void copyLink()}>{copied ? <AnimatedCheck size={15} /> : <Copy size={15} aria-hidden="true" />}{copied ? "Copiado" : "Copiar link"}</button></div>
          <p className="m-0 wrap-anywhere text-sm font-semibold leading-6 text-primary">{window.location.origin}/<wbr />{slug}</p>
        </div>
      </div>}
      {sharing}
      {celebrate && <button type="button" className={`${buttonClasses.ghost.md} w-full animate-fade-in rounded-t-none border-t border-line pt-3 [animation-delay:340ms] motion-reduce:animate-none`} onClick={() => onCelebrate?.(false)}>Voltar ao painel</button>}
      {data.plan === "free" && !celebrate && <>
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
                      className={`h-full origin-left animate-bar-fill rounded-full motion-reduce:animate-none ${atLimit ? "bg-danger" : nearLimit ? "bg-warning" : "bg-primary"}`}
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
    {!celebrate && <PlanDiscovery key={data.plan} slug={slug} data={data} name={name}/>}
  </>;
}
