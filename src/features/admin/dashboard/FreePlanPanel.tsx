import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../../shared/api/http";
import { buttonClasses } from "../../../shared/styles/controls";
import type { CommercialStatus } from "./useCommercialStatus";

type Resource = keyof CommercialStatus["usage"];

const labels: Record<Resource, string> = {
  churches: "Igrejas",
  events: "Eventos neste mês",
  channels: "Canais oficiais",
  highlights: "Destaques",
};

export function FreePlanPanel({ slug, data, hasChurch }: { slug: string; data?: CommercialStatus | null; hasChurch?: boolean }) {
  const client = useQueryClient();
  const path = `/api/v1/admin/tenants/${slug}/commercial`;
  const key = ["commercial", slug];
  const publish = useMutation({
    mutationFn: () => apiFetch<void>(path + "/publish", { method: "POST" }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      toast.success("Página publicada");
    },
  });

  if (data?.plan !== "free") return null;

  const admin = `/${slug}/admin`;
  const churchAdded = hasChurch ?? data.usage.churches > 0;
  const publicPath = `/${slug}`;
  const setupSteps = [
    { label: "Conferir os dados da paróquia", href: admin + "/paroquia/dados" },
    { label: "Cadastrar a Matriz", href: admin + "/paroquia/igrejas", done: churchAdded },
    { label: "Adicionar uma celebração ou evento", href: admin + "/calendario?action=new", done: data.usage.events > 0 },
    { label: "Adicionar um canal de contato", href: admin + "/site/canais", done: data.usage.channels > 0 },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(publicPath, window.location.origin).href);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Abra a página pública para copiar o endereço.");
    }
  }

  return (
    <section aria-labelledby="free-plan-title" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="free-plan-title" className="m-0 font-display text-xl font-medium">
              {data.published ? "Plano Gratuito" : "Prepare sua página"}
            </h2>
            <span
              className={`inline-flex min-h-6 items-center rounded-full px-2.5 text-xs font-semibold ${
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
              : data.published
                ? "Página publicada e disponível para os fiéis."
                : "Confira os dados e adicione o conteúdo essencial. Publique quando a página estiver pronta."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data.published ? (
            <>
              <Link className={buttonClasses.secondary.sm} to={publicPath}>
                <ExternalLink size={15} aria-hidden="true" />
                Abrir página pública
              </Link>
              <button className={buttonClasses.ghost.sm} type="button" onClick={() => void copyLink()}>
                <Copy size={15} aria-hidden="true" />
                Copiar link público
              </button>
              <Link className={buttonClasses.ghost.sm} to="/#planos">
                Ver opções de plano
              </Link>
            </>
          ) : !data.suspended ? (
            <button
              className={buttonClasses.primary.md}
              type="button"
              disabled={publish.isPending}
              onClick={() => publish.mutate()}
            >
              {publish.isPending ? "Publicando…" : "Publicar página"}
            </button>
          ) : null}
        </div>
      </div>

      {!data.published ? (
        <ul className="my-4 list-none divide-y divide-line/70 border-y border-line/70 p-0 text-sm">
          {setupSteps.map(step => (
            <li key={step.href} className="flex flex-wrap items-center justify-between gap-x-3">
              <Link className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline" to={step.href}>
                {step.label}
              </Link>
              {step.done ? (
                <span className="inline-flex items-center gap-1 pb-2 text-xs font-semibold text-success sm:pb-0">
                  <Check size={14} aria-hidden="true" />
                  Adicionado
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="mb-0 mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {(Object.keys(labels) as Resource[]).map(resource => (
          <div key={resource} className="rounded-xl bg-canvas px-3 py-2.5">
            <dt className="text-xs font-medium text-muted">{labels[resource]}</dt>
            <dd className="m-0 mt-0.5 text-sm font-semibold tabular-nums text-ink">
              {data.limits[resource] === 0 ? "Fora do plano" : `${data.usage[resource]} de ${data.limits[resource]}`}
            </dd>
          </div>
        ))}
      </dl>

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

      {publish.isError ? (
        <p role="alert" className="mb-0 mt-3 text-sm font-semibold text-danger">
          Não foi possível publicar. Tente novamente.
        </p>
      ) : null}
    </section>
  );
}
