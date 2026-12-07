import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../../shared/api/http";
import { buttonClasses } from "../../../shared/styles/controls";
import type { CommercialStatus } from "./useCommercialStatus";

type Resource = keyof CommercialStatus["usage"];

const labels: Record<Resource, string> = {
  churches: "Igrejas", events: "Eventos neste mês", channels: "Canais oficiais", highlights: "Destaques",
};

export function FreePlanPanel({ slug, data, hasChurch }: { slug: string; data?: CommercialStatus | null; hasChurch?: boolean }) {
  const client = useQueryClient();
  const path = `/api/v1/admin/tenants/${slug}/commercial`;
  const key = ["commercial", slug];
  const publish = useMutation({
    mutationFn: () => apiFetch<void>(path + "/publish", { method: "POST" }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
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
  return <section aria-labelledby="free-plan-title" className="rounded-2xl border border-line bg-surface p-5">
    <h2 id="free-plan-title" className="m-0 font-display text-2xl">{data.published ? "Plano Gratuito" : "Prepare sua página"}</h2>
    <p className="mb-3 mt-2 text-muted">{data.suspended ? "A página está suspensa. Você pode continuar editando os dados. Fale com a equipe do Paroquial para solicitar a revisão." : data.published ? "Página publicada." : "Confira os dados e adicione o conteúdo que sua comunidade precisa encontrar. Publique quando a página estiver pronta."}</p>
    {!data.published && <ul className="my-4 list-none divide-y divide-line p-0 text-sm">
      {setupSteps.map(step => <li key={step.href} className="flex flex-wrap items-center justify-between gap-x-3">
        <Link className="inline-flex min-h-11 items-center font-semibold text-primary underline" to={step.href}>{step.label}</Link>
        {step.done && <span className="pb-2 text-muted sm:pb-0">Adicionado</span>}
      </li>)}
    </ul>}
    <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {(Object.keys(labels) as Resource[]).map(resource => <div key={resource}>
        <dt className="text-sm text-muted">{labels[resource]}</dt>
        <dd className="m-0 font-bold">{data.limits[resource] === 0 ? "Fora do plano" : `${data.usage[resource]} de ${data.limits[resource]}`}</dd>
      </div>)}
    </dl>
    {data.published && <ul className="my-4 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-sm font-semibold text-primary">
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/paroquia/dados"}>Completar dados</Link></li>
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/paroquia/igrejas"}>{(hasChurch ?? data.usage.churches > 0) ? "Gerenciar Matriz" : "Cadastrar a Matriz"}</Link></li>
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/calendario?action=new"}>Adicionar evento</Link></li>
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/site/canais"}>Adicionar canal</Link></li>
    </ul>}
    <div className="flex flex-wrap gap-2">
      {data.published ? <>
        <Link className={buttonClasses.primary.md} to={publicPath}>Abrir página pública</Link>
        <button className={buttonClasses.secondary.md} type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(new URL(publicPath, window.location.origin).href);
            toast.success("Link copiado.");
          } catch {
            toast.error("Não foi possível copiar. Abra a página pública para copiar o endereço.");
          }
        }}>Copiar link público</button>
        <Link className={buttonClasses.ghost.md} to="/#planos">Ver opções de plano</Link>
      </> : !data.suspended && <button className={buttonClasses.primary.md} type="button" disabled={publish.isPending} onClick={() => publish.mutate()}>{publish.isPending ? "Publicando…" : "Publicar página"}</button>}
    </div>
    {publish.isError && <p role="alert" className="text-danger">Não foi possível publicar. Tente novamente.</p>}
  </section>;
}
