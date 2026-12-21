import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BarChart3, CalendarDays, ChevronDown, Church, Eye, ExternalLink, Facebook, Home, Instagram, Link2, MousePointer2, Youtube, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { analyticsPeriods, getTenantAnalytics, publicPages, type AnalyticsPeriod, type PublicPage } from "../../../shared/api/analytics";
import type { PublicLink } from "../../../shared/api/links";
import { buttonClasses } from "../../../shared/styles/controls";
import { resolveLinkIcon } from "../../links/linkPresentation";
import { AdminNotice } from "../AdminNotice";
import { AnalyticsTrend } from "./AnalyticsTrend";
import { AnalyticsHourly } from "./AnalyticsHourly";

const number = new Intl.NumberFormat("pt-BR");
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const pages: Record<PublicPage, { label: string; icon: LucideIcon }> = {
  home: { label: "Início", icon: Home },
  calendar: { label: "Agenda", icon: CalendarDays },
  churches: { label: "Igrejas", icon: Church },
  links: { label: "Canais oficiais", icon: Link2 },
};

function channelBrand(icon: LucideIcon, channel?: PublicLink) {
  if (icon === Instagram) return "text-pink-700";
  if (icon === Facebook) return "text-blue-700";
  if (icon === Youtube) return "text-red-700";
  if (channel?.iconKey === "whatsapp" || /(?:wa\.me|whatsapp\.com)/i.test(channel?.url ?? "")) return "text-green-700";
  return "text-muted";
}

export function DashboardAnalytics({ tenant, base, channels }: { tenant: string; base: string; channels?: PublicLink[] }) {
  const [period, setPeriod] = useState<AnalyticsPeriod>(30);
  const query = useQuery({
    queryKey: ["admin", "analytics", tenant, period],
    queryFn: ({ signal }) => getTenantAnalytics(tenant, period, signal),
    enabled: Boolean(tenant),
    staleTime: 30_000,
    retry: false,
  });
  const data = query.data;
  const channelsById = new Map(channels?.map(channel => [channel.id, channel]));
  const pageRows = publicPages.map(id => ({ id, ...pages[id], count: data?.viewsByPage[id] ?? 0 }));
  const linkRows = (data?.topLinks ?? []).map(link => {
    const channel = channelsById.get(link.id);
    const icon = channel ? resolveLinkIcon(channel) : ExternalLink;
    return { id: link.id, label: link.title, count: link.clicks, icon, iconClass: channelBrand(icon, channel) };
  });

  return <section aria-labelledby="analytics-heading" className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5">
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div>
        <h2 id="analytics-heading" className="m-0 flex items-center gap-2 font-display text-xl font-medium">
          <BarChart3 size={18} aria-hidden="true" className="shrink-0 text-primary" />Acessos do site
        </h2>
        <p className="mb-0 mt-1 text-sm text-muted">Atividade nas páginas e nos links do site público.</p>
      </div>
      <span className="relative ml-auto inline-flex shrink-0 items-center self-start">
        <select aria-label="Período dos acessos" value={period} onChange={event => {
          const selected = analyticsPeriods.find(days => String(days) === event.target.value);
          if (selected !== undefined) setPeriod(selected);
        }} className="h-10 max-w-full !appearance-none rounded-xl border border-control-border bg-surface bg-none py-0 pl-3.5 pr-9 text-sm font-semibold leading-none text-ink transition-colors hover:border-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus">
          {analyticsPeriods.map(days => <option key={days} value={days}>{days === 1 ? "Hoje" : `Últimos ${days} dias`}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" size={16} aria-hidden="true" />
      </span>
    </header>

    <p role="status" className="sr-only">
      {query.isPending ? "Carregando acessos…" : query.isFetching ? "Atualizando acessos…" : query.isSuccess ? (period === 1 ? "Acessos de hoje atualizados." : `Acessos atualizados para os últimos ${period} dias.`) : ""}
    </p>
    <div aria-busy={query.isFetching} className="mt-4 grid min-w-0 gap-4">
      {query.isPending ? <AnalyticsSkeleton /> : query.isError || !data ? <AdminNotice>
        Acessos indisponíveis para este período.
        <button type="button" className={buttonClasses.ghost.md + " ml-1"} onClick={() => void query.refetch()}>Tentar novamente</button>
      </AdminNotice> : <>
        <dl className="m-0 grid grid-cols-2 gap-2 sm:gap-3">
          <Metric label="Visualizações de páginas" value={data.pageViews} icon={Eye} />
          <Metric label="Cliques em links" value={data.linkClicks} icon={MousePointer2} />
        </dl>
        <p className="m-0 text-sm text-muted">Cada abertura ou recarga de página pode contar novamente, inclusive em testes.</p>
        {period === 1 ? <AnalyticsHourly data={data.hourly} /> : data.pageViews > 0 && data.dailyViews?.length ? <AnalyticsTrend key={`${tenant}:${data.dailyViews[0].date}:${period}`} days={data.dailyViews} /> : null}
        <div className="grid min-w-0 gap-5 border-t border-line pt-4 md:grid-cols-2 md:gap-6">
          <Ranking title="Páginas mais acessadas" rows={pageRows} total={data.pageViews} empty="Nenhuma visualização registrada no período." />
          <div className="min-w-0 border-t border-line pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Ranking title="Links mais clicados" rows={linkRows} total={data.linkClicks} empty="Nenhum clique registrado no período." />
            <Link to={base + "/site/canais"} className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              Gerenciar canais <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </>}
    </div>
  </section>;
}

function Metric({ label, value, icon: Icon }: { label: string; value: number; icon: LucideIcon }) {
  return <div className="grid min-w-0 grid-rows-[1fr_auto] gap-2 rounded-xl border border-line bg-selection/30 px-3 py-3 sm:px-4">
    <dt className="flex min-w-0 items-start gap-1.5 text-sm leading-5 text-muted">
      <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" /><span>{label}</span>
    </dt>
    <dd className="m-0 break-words text-3xl font-semibold leading-tight tabular-nums">{number.format(value)}</dd>
  </div>;
}

type RankingRow = { id: string; label: string; count: number; icon: LucideIcon; iconClass?: string };

function Ranking({ title, rows, total, empty }: { title: string; rows: RankingRow[]; total: number; empty: string }) {
  const ranked = rows.filter(row => row.count > 0).sort((a, b) => b.count - a.count);
  return <section aria-label={title} className="min-w-0">
    <h3 className="m-0 font-display text-lg font-medium">{title}</h3>
    {ranked.length ? <ol className="m-0 mt-3 grid list-none gap-3 p-0" role="list" aria-label={title}>
      {ranked.map(({ id, label, count, icon: Icon, iconClass }) => {
        const share = total > 0 ? count / total : 0;
        return <li key={id} className="grid min-w-0 grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 text-sm">
          <Icon size={16} aria-hidden="true" className={iconClass ?? "text-muted"} />
          <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
          <span className="flex flex-wrap justify-end gap-x-2 text-right tabular-nums">
            <span className="font-semibold">{number.format(count)}</span>
            <span className="min-w-[3.5em] text-muted">{percent.format(share)}</span>
          </span>
          <span className="col-span-2 col-start-2 block h-1.5 overflow-hidden rounded-full bg-selection" aria-hidden="true">
            <span className="block h-full rounded-full bg-primary/65" style={{ width: `${Math.min(1, share) * 100}%` }} />
          </span>
        </li>;
      })}
    </ol> : <p className="mb-0 mt-2 text-sm text-muted">{empty}</p>}
  </section>;
}

function AnalyticsSkeleton() {
  return <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse">
    <div className="grid grid-cols-2 gap-2 rounded-xl bg-selection/45 p-3">
      {[0, 1].map(item => <div key={item} className="grid gap-2">
        <span className="h-4 w-3/4 rounded bg-selection" />
        <span className="h-8 w-1/3 rounded bg-selection" />
      </div>)}
    </div>
    <div className="h-36 rounded-lg bg-selection/45 sm:h-40" />
    <div className="grid gap-4 sm:grid-cols-2">
      {[0, 1].map(item => <div key={item} className="grid gap-3">
        <span className="h-5 w-1/2 rounded bg-selection" />
        <span className="h-2 w-full rounded bg-selection/60" />
        <span className="h-2 w-3/4 rounded bg-selection/60" />
      </div>)}
    </div>
  </div>;
}
