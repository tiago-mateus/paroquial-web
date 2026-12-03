import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiFetch } from "../../../shared/api/http";
import { freemiumEnabled } from "../../../shared/launchMode";
import { buttonClasses } from "../../../shared/styles/controls";

type Resource = "channels" | "churches" | "events" | "highlights";
type CommercialStatus = {
  plan: string; published: boolean;
  usage: Record<Resource, number>;
  limits: Record<Resource, number | null>;
};

const labels: Record<Resource, string> = {
  churches: "Igrejas", events: "Eventos neste mês", channels: "Canais oficiais", highlights: "Destaques",
};

export function FreePlanPanel({ slug }: { slug: string }) {
  const client = useQueryClient();
  const path = `/api/v1/admin/tenants/${slug}/commercial`;
  const key = ["commercial", slug];
  const { data } = useQuery({
    queryKey: key, enabled: freemiumEnabled && Boolean(slug), retry: false,
    queryFn: () => apiFetch<CommercialStatus | null>(path),
  });
  const publish = useMutation({
    mutationFn: () => apiFetch<void>(path + "/publish", { method: "POST" }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
    },
  });
  if (data?.plan !== "free") return null;
  const admin = `/${slug}/admin`;
  return <section aria-labelledby="free-plan-title" className="rounded-2xl border border-line bg-surface p-5">
    <h2 id="free-plan-title" className="m-0 font-display text-2xl">Plano Gratuito</h2>
    <p className="mb-3 mt-2 text-muted">{data.published ? "Página publicada." : "Página em preparação. Confira as informações e publique quando estiver pronta."}</p>
    <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {(Object.keys(labels) as Resource[]).map(resource => <div key={resource}>
        <dt className="text-sm text-muted">{labels[resource]}</dt>
        <dd className="m-0 font-bold">{data.usage[resource]} de {data.limits[resource]}</dd>
      </div>)}
    </dl>
    <ul className="my-4 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-sm font-semibold text-primary">
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/paroquia/dados"}>Completar dados</Link></li>
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/paroquia/igrejas"}>Cadastrar a Matriz</Link></li>
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/calendario?action=new"}>Adicionar evento</Link></li>
      <li><Link className="inline-flex min-h-11 items-center underline" to={admin + "/site/canais"}>Adicionar canal</Link></li>
    </ul>
    <div className="flex flex-wrap gap-2">
      {data.published ? <Link className={buttonClasses.primary.md} to={`/${slug}`}>Abrir página pública</Link>
        : <button className={buttonClasses.primary.md} type="button" disabled={publish.isPending} onClick={() => publish.mutate()}>Publicar página</button>}
      <Link className={buttonClasses.ghost.md} to="/#planos">Ver opções de plano</Link>
    </div>
    {publish.isError && <p role="alert" className="text-danger">Não foi possível publicar. Tente novamente.</p>}
  </section>;
}
