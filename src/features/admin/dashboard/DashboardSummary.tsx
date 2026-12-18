import { ChevronRight, Church, Link2, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { useDashboardData } from "./useDashboardData";

type DashboardData = ReturnType<typeof useDashboardData>;

export function DashboardSummary({ base, data }: { base: string; data: DashboardData }) {
  const { churches, links } = data;
  const cards = [
    { label: "Igrejas e capelas", action: "Ver cadastro", icon: Church, count: churches.data?.length, query: churches, href: base + "/paroquia/igrejas" },
    { label: "Canais ativos", action: "Ver canais", icon: Link2, count: links.data?.filter(link => link.isActive !== false).length, query: links, href: base + "/site/canais" },
  ];

  return (
    <ul aria-label="Resumo da paróquia" className="m-0 grid min-w-0 grid-cols-2 list-none gap-3 p-0 sm:gap-4">
      {cards.map(({ label, action, icon, count, query, href }) => (
        <li key={label} className="min-w-0">
          <SummaryCard label={label} action={action} icon={icon} count={count} href={href} loading={query.isPending} error={query.isError} />
        </li>
      ))}
    </ul>
  );
}

function SummaryCard({ label, action, icon: Icon, count, href, loading, error }: {
  label: string;
  action: string;
  icon: LucideIcon;
  count?: number;
  href: string;
  loading: boolean;
  error: boolean;
}) {
  const value = loading ? "…" : error || count === undefined ? "—" : count;
  return (
    <Link
      to={href}
      aria-label={`${label} ${loading ? "Carregando…" : error || count === undefined ? "Indisponível" : count}`}
      className="group flex h-full min-w-0 touch-manipulation flex-col rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-primary/40 hover:bg-selection/20 focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-selection/70 text-primary" aria-hidden="true">
          <Icon size={18} />
        </span>
        <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </div>
      <span className="mt-3 block text-3xl font-semibold leading-none tabular-nums text-ink">{value}</span>
      <span className="mt-1.5 block text-sm font-medium text-muted">{label}</span>
      <span className="sr-only">{action}</span>
    </Link>
  );
}
