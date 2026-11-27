import { useQuery } from "@tanstack/react-query";
import { BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";
import { getTenantAnalytics, publicPages, type PublicPage } from "../../../shared/api/analytics";
import { buttonClasses } from "../../../shared/styles/controls";
import { AdminNotice } from "../AdminNotice";

const format = new Intl.NumberFormat("pt-BR");
const labels: Record<PublicPage, string> = {
  home: "Início",
  calendar: "Agenda",
  churches: "Igrejas",
  links: "Canais oficiais",
};

export function DashboardAnalytics({ tenant, base }: { tenant: string; base: string }) {
  const query = useQuery({
    queryKey: ["admin", "analytics", tenant],
    queryFn: () => getTenantAnalytics(tenant),
    enabled: Boolean(tenant),
    staleTime: 30_000,
    retry: false,
  });
  const data = query.data;
  return <section aria-labelledby="analytics-heading" className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="analytics-heading" className="m-0 flex items-center gap-2 font-display text-xl">
        <BarChart3 size={20} aria-hidden="true" className="text-primary" />Acessos do site
      </h2>
      <p className="m-0 text-sm text-muted">Últimos 30 dias</p>
    </div>
    {query.isPending ? <p role="status" className="mb-0 mt-4 text-sm text-muted">Carregando acessos…</p> :
      query.isError || !data ? <AdminNotice className="mt-4">
        Acessos indisponíveis no momento.
        <button type="button" className={buttonClasses.ghost.md + " ml-1"} onClick={() => void query.refetch()}>Tentar novamente</button>
      </AdminNotice> : <>
        <dl className="my-4 grid grid-cols-2 gap-3 border-y border-line py-4">
          <div className="min-w-0">
            <dt className="text-sm text-muted">Visualizações de páginas</dt>
            <dd className="m-0 mt-1 break-words text-2xl font-bold tabular-nums">{format.format(data.pageViews)}</dd>
          </div>
          <div className="min-w-0 border-l border-line pl-3 sm:pl-5">
            <dt className="text-sm text-muted">Cliques em links</dt>
            <dd className="m-0 mt-1 break-words text-2xl font-bold tabular-nums">{format.format(data.linkClicks)}</dd>
          </div>
        </dl>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="m-0 text-sm font-bold">Acessos por página</h3>
            {data.pageViews ? <dl className="m-0 mt-2 divide-y divide-line">
              {publicPages.map(page => <div key={page} className="flex justify-between gap-2 py-2 text-sm">
                <dt>{labels[page]}</dt><dd className="m-0 shrink-0 font-semibold tabular-nums">{format.format(data.viewsByPage[page] ?? 0)}</dd>
              </div>)}
            </dl> : <p className="mb-0 mt-2 text-sm text-muted">Nenhuma visualização registrada no período.</p>}
          </div>
          <div>
            <h3 className="m-0 text-sm font-bold">Links mais clicados</h3>
            {data.topLinks.length ? <ol className="m-0 mt-2 list-none divide-y divide-line p-0" role="list">
              {data.topLinks.map(link => <li key={link.id} className="flex justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 break-words">{link.title}</span>
                <span className="shrink-0 font-semibold tabular-nums">{format.format(link.clicks)}</span>
              </li>)}
            </ol> : <p className="mb-0 mt-2 text-sm text-muted">Nenhum clique registrado no período.</p>}
            <Link className={buttonClasses.ghost.md + " -ml-3 mt-1"} to={base + "/site/canais"}>Gerenciar canais</Link>
          </div>
        </div>
      </>}
  </section>;
}
