import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, ChevronUp, Copy, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../../shared/api/http";
import { trackProductEvent } from "../../../shared/lib/productAnalytics";
import { buttonClasses } from "../../../shared/styles/controls";
import { ContextualUpsellCard, type UpsellResource } from "../../subscription/UpsellNotice";
import type { CommercialStatus } from "./useCommercialStatus";

type Resource = keyof CommercialStatus["usage"];

const labels: Record<Resource, string> = {
  churches: "Igrejas",
  events: "Eventos neste mês",
  channels: "Canais oficiais",
  highlights: "Destaques",
};

function dismissalKey(slug: string) {
  return `paroquial:onboarding-dismissed:${slug}`;
}

function readDismissed(slug: string): boolean {
  try {
    return window.localStorage.getItem(dismissalKey(slug)) === "1";
  } catch {
    return false;
  }
}

function saveDismissed(slug: string, value: boolean) {
  try {
    if (value) window.localStorage.setItem(dismissalKey(slug), "1");
    else window.localStorage.removeItem(dismissalKey(slug));
  } catch {
    // Ignore storage unavailability
  }
}

export function FreePlanPanel({ slug, data, hasChurch }: { slug: string; data?: CommercialStatus | null; hasChurch?: boolean }) {
  const client = useQueryClient();
  const path = `/api/v1/admin/tenants/${slug}/commercial`;
  const key = ["commercial", slug];
  const [dismissed, setDismissed] = useState(() => readDismissed(slug));
  const publish = useMutation({
    mutationFn: () => apiFetch<void>(path + "/publish", { method: "POST" }),
    onSuccess: async () => {
      trackProductEvent("parish_published", { plan: data?.plan ?? "free" });
      await client.invalidateQueries({ queryKey: key });
      toast.success("Página publicada!");
    },
  });

  useEffect(() => {
    setDismissed(readDismissed(slug));
  }, [slug]);

  if (data?.plan !== "free") return null;

  const admin = `/${slug}/admin`;
  const churchAdded = hasChurch ?? data.usage.churches > 0;
  const publicPath = `/${slug}`;
  const setupSteps = [
    { id: "account", label: "Criar sua conta", href: admin, done: true },
    { id: "parish", label: "Configurar sua paróquia", href: admin + "/paroquia/dados", done: true },
    { id: "church", label: "Adicionar sua primeira igreja", href: admin + "/paroquia/igrejas", done: churchAdded },
    { id: "event", label: "Cadastrar uma celebração", href: admin + "/calendario?action=new", done: data.usage.events > 0 },
    { id: "customize", label: "Personalizar a página inicial", href: admin + "/site/canais", done: data.usage.channels > 0 },
    { id: "publish", label: "Publicar e compartilhar seu site", href: publicPath, done: data.published },
  ];

  const completedCount = setupSteps.filter((step) => step.done).length;
  const progressPercent = Math.round((completedCount / setupSteps.length) * 100);
  const allCompleted = completedCount === setupSteps.length;

  const nearOrAtLimitResource = (Object.keys(labels) as Resource[]).find((resource) => {
    const limit = data.limits[resource];
    if (limit === null || limit <= 0) return false;
    return data.usage[resource] / limit >= 0.8;
  });

  function toggleDismiss(next: boolean) {
    setDismissed(next);
    saveDismissed(slug, next);
    trackProductEvent(next ? "onboarding_dismissed" : "onboarding_resumed", {
      completedCount,
      totalSteps: setupSteps.length,
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(publicPath, window.location.origin).href);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Abra a página pública para copiar o endereço.");
    }
  }

  if (dismissed && !nearOrAtLimitResource) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-sm">
        <span className="text-muted">
          Plano Gratuito · <strong className="font-semibold text-ink">{completedCount} de {setupSteps.length}</strong> primeiros passos concluídos
        </span>
        <button
          type="button"
          className={buttonClasses.ghost.sm}
          onClick={() => toggleDismiss(false)}
        >
          <ChevronDown size={15} aria-hidden="true" />
          Retomar primeiros passos
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="free-plan-title" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="free-plan-title" className="m-0 font-display text-xl font-medium">
              {allCompleted ? "Plano Gratuito" : "Primeiros passos da paróquia"}
            </h2>
            <span
              className={`inline-flex min-h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold ${
                data.suspended
                  ? "bg-danger/10 text-danger"
                  : data.published
                    ? "bg-success/10 text-success"
                    : "bg-selection text-primary"
              }`}
            >
              {data.suspended ? "Suspensa" : data.published ? "Publicada" : "Em preparação"}
            </span>
          </div>
          <p className="mb-0 mt-1 text-sm leading-5 text-muted">
            {data.suspended
              ? "A página está suspensa. Você pode continuar editando os dados. Fale com a equipe do Paroquial para solicitar a revisão."
              : allCompleted
                ? "Tudo pronto! Seu site está no ar para os fiéis."
                : data.published
                  ? "Seu site já está no ar! Complete as etapas restantes quando quiser."
                  : "Complete as etapas abaixo para deixar o espaço digital da sua comunidade pronto para publicar."}
          </p>
        </div>

        <button
          type="button"
          aria-label="Minimizar primeiros passos"
          title="Minimizar primeiros passos"
          className="inline-flex size-9 shrink-0 touch-manipulation items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          onClick={() => toggleDismiss(true)}
        >
          <ChevronUp size={18} aria-hidden="true" />
        </button>
      </div>

      {!allCompleted ? (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-muted">
            <span>Progresso inicial</span>
            <span className="tabular-nums text-ink">{completedCount} de {setupSteps.length} ({progressPercent}%)</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progresso de configuração da paróquia"
            className="h-2 overflow-hidden rounded-full bg-canvas"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ul className="my-4 list-none divide-y divide-line/70 border-y border-line/70 p-0 text-sm">
            {setupSteps.map((step, index) => (
              <li key={step.id} className="flex flex-wrap items-center justify-between gap-x-3">
                <Link
                  className={`inline-flex min-h-11 items-center gap-2.5 hover:underline ${
                    step.done ? "font-medium text-muted" : "font-semibold text-primary"
                  }`}
                  to={step.href}
                >
                  <span
                    className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                      step.done ? "bg-success/15 text-success" : "bg-selection text-primary"
                    }`}
                  >
                    {step.done ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : index + 1}
                  </span>
                  <span>{step.label}</span>
                </Link>
                {step.done ? (
                  <span className="inline-flex items-center gap-1 pb-2 text-xs font-semibold text-success sm:pb-0">
                    Concluída
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!data.published && !data.suspended ? (
        <div className="mt-4">
          <button
            className={`${buttonClasses.primary.md} w-full sm:w-auto`}
            type="button"
            disabled={publish.isPending}
            onClick={() => publish.mutate()}
          >
            {publish.isPending ? "Publicando…" : "Publicar página"}
          </button>
        </div>
      ) : null}

      {data.published ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link className={buttonClasses.secondary.sm} to={publicPath}>
            <ExternalLink size={15} aria-hidden="true" />
            Abrir site
          </Link>
          <button className={buttonClasses.ghost.sm} type="button" onClick={() => void copyLink()}>
            <Copy size={15} aria-hidden="true" />
            Copiar link
          </button>
        </div>
      ) : null}

      {data.published || nearOrAtLimitResource ? (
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
      ) : null}

      {data.published ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line/70 pt-2 text-sm font-semibold text-primary">
          <Link className="inline-flex min-h-10 items-center hover:underline" to={admin + "/paroquia/igrejas"}>
            {churchAdded ? "Gerenciar Matriz" : "Cadastrar a Matriz"}
          </Link>
          <Link className="inline-flex min-h-10 items-center hover:underline" to={admin + "/paroquia/dados"}>
            Completar dados
          </Link>
          <Link className="inline-flex min-h-10 items-center hover:underline" to={admin + "/calendario?action=new"}>
            Adicionar evento
          </Link>
          <Link className="inline-flex min-h-10 items-center hover:underline" to={admin + "/site/canais"}>
            Adicionar canal
          </Link>
        </div>
      ) : null}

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

      {publish.isError ? (
        <p role="alert" className="mb-0 mt-3 text-sm font-semibold text-danger">
          Não foi possível publicar. Tente novamente.
        </p>
      ) : null}
    </section>
  );
}
