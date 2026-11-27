import { CalendarDays, CalendarRange, ChevronRight, Church, Link2, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { parseWallClock, shiftDateKey, wallDateKey } from "../../../shared/lib/parishTime";
import type { AgendaOverview } from "./agendaOverview";
import { DASHBOARD_DAYS, type useDashboardData } from "./useDashboardData";

type DashboardData = ReturnType<typeof useDashboardData>;

export function DashboardSummary({ base, overview, data }: { base: string; overview: AgendaOverview; data: DashboardData }) {
  const { events, churches, links } = data;
  const today = overview.todayKey;
  const tomorrow = shiftDateKey(today, 1);
  const lastDay = shiftDateKey(today, DASHBOARD_DAYS);
  const upcomingCount = events.data?.filter(event => {
    const start = parseWallClock(event.start);
    if (start === null) return false;
    const day = wallDateKey(start);
    return tomorrow <= day && day <= lastDay;
  }).length;
  const cards = [
    { label: "Atividades hoje", icon: CalendarDays, count: overview.today.length, query: events, href: base + "/calendario?date=" + today, featured: true },
    { label: "Próximos 7 dias", icon: CalendarRange, count: upcomingCount, query: events, href: base + "/calendario?date=" + tomorrow },
    { label: "Igrejas e capelas", icon: Church, count: churches.data?.length, query: churches, href: base + "/paroquia/igrejas" },
    { label: "Canais ativos", icon: Link2, count: links.data?.filter(link => link.isActive !== false).length, query: links, href: base + "/site/canais" },
  ];

  return <ul aria-label="Resumo da paróquia" className="m-0 grid min-w-0 list-none gap-3 p-0 min-[360px]:grid-cols-2 @4xl/admin:grid-cols-4">
    {cards.map(({ label, icon, count, query, href, featured }) => <li key={label} className="min-w-0">
      <SummaryCard label={label} icon={icon} count={count} href={href} featured={featured} loading={query.isPending} error={query.isError} />
    </li>)}
  </ul>;
}

function SummaryCard({ label, icon: Icon, count, href, featured, loading, error }: {
  label: string;
  icon: LucideIcon;
  count?: number;
  href: string;
  featured?: boolean;
  loading: boolean;
  error: boolean;
}) {
  const value = loading ? "Carregando…" : error || count === undefined ? "Indisponível" : count;
  return <Link to={href} aria-label={label + " " + value} className={`flex h-full min-h-28 min-w-0 flex-col justify-between gap-3 rounded-xl border border-line p-3 no-underline hover:border-primary hover:bg-selection/60 sm:p-4 ${featured ? "bg-selection/50" : "bg-surface"}`}>
    <span className="flex items-start gap-2 text-sm font-semibold leading-5 text-ink">
      <Icon size={18} aria-hidden="true" className="mt-px shrink-0 text-primary" />
      {label}
    </span>
    <span className="flex min-h-8 items-center justify-between gap-1">
      <span className={typeof value === "number" ? "text-2xl font-semibold leading-none tabular-nums text-ink sm:text-3xl" : "text-sm text-muted"}>{value}</span>
      <ChevronRight size={17} aria-hidden="true" className="shrink-0 text-muted" />
    </span>
  </Link>;
}
