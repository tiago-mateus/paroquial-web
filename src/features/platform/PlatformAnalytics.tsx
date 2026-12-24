import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Globe,
  TrendingUp,
  Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/http";
import { buttonClasses } from "../../shared/styles/controls";

type TrendRow = {
  day: string;
  visits: number;
  starts: number;
  accounts: number;
  published: number;
  shares: number;
  paid: number;
};

type OriginRow = {
  channel: string;
  visitors: number;
  starts: number;
  accounts: number;
};

type Report = {
  days: number;
  funnel: Record<string, number | null>;
  totals: Record<string, number>;
  trend: TrendRow[];
  origins?: OriginRow[];
};

const originLabels: Record<string, string> = {
  direct: "Link direto",
  google: "Google (busca orgânica)",
  bing: "Bing (busca orgânica)",
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
};
function formatOriginLabel(channel: string) {
  if (originLabels[channel]) return originLabels[channel];
  if (channel.startsWith("utm:")) return `Campanha: ${channel.slice(4)}`;
  return channel;
}

type TrendMetric = "visits" | "starts" | "accounts" | "published" | "paid";

const trendMetrics: { key: TrendMetric; label: string; description: string }[] = [
  { key: "visits", label: "Visitas", description: "Acessos registrados por dia (inclui visitas repetidas)." },
  { key: "starts", label: "Cadastros iniciados", description: "Vezes em que alguém começou a preencher o cadastro." },
  { key: "accounts", label: "Contas criadas", description: "Novas contas concluídas naquele dia." },
  { key: "published", label: "Sites publicados", description: "Paróquias que colocaram o site no ar naquele dia." },
  { key: "paid", label: "Assinaturas", description: "Pagamentos que ativaram um plano pago naquele dia." },
];

const coreStages = [
  ["visitors", "Visitantes únicos"],
  ["started", "Cadastro iniciado"],
  ["accounts", "Conta criada"],
  ["published", "Site publicado"],
  ["paid", "Assinatura confirmada"],
] as const;

const allStages = [
  ["visitors", "Visitantes únicos"],
  ["clicked", "Interesse no cadastro"],
  ["started", "Cadastro iniciado"],
  ["accounts", "Conta criada"],
  ["parishes", "Paróquia criada"],
  ["churches", "Matriz cadastrada"],
  ["masses", "Missa cadastrada"],
  ["contacts", "Canal oficial cadastrado"],
  ["verified", "E-mail confirmado"],
  ["published", "Site publicado"],
  ["shared", "Compartilhamento iniciado"],
  ["paid", "Assinatura confirmada"],
] as const;

const number = new Intl.NumberFormat("pt-BR");
const percent = (value: number, total: number) =>
  total > 0 ? `${(value / total * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—";

function findBiggestBottleneck(funnel: Record<string, number | null>) {
  let worst: { fromLabel: string; toLabel: string; from: number; to: number; rate: number } | null = null;
  for (let i = 0; i < coreStages.length - 1; i++) {
    const [fromKey, fromLabel] = coreStages[i];
    const [toKey, toLabel] = coreStages[i + 1];
    const from = funnel[fromKey] ?? 0;
    const to = funnel[toKey] ?? 0;
    if (from <= 0) continue;
    const rate = to / from;
    if (!worst || rate < worst.rate) {
      worst = { fromLabel, toLabel, from, to, rate };
    }
  }
  return worst;
}

export function PlatformAnalytics() {
  const [days, setDays] = useState(30);
  const [showAllStages, setShowAllStages] = useState(false);
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("visits");
  const [showTable, setShowTable] = useState(true);

  const report = useQuery({
    queryKey: ["platform-analytics", days],
    queryFn: ({ signal }) => apiFetch<Report>(`/api/v1/platform/analytics?days=${days}`, { signal }),
    retry: false,
    gcTime: 0,
  });

  const data = report.data;
  const visitors = data?.funnel.visitors ?? 0;
  const displayedStages = showAllStages ? allStages : coreStages;
  const bottleneck = data ? findBiggestBottleneck(data.funnel) : null;

  const trend = data?.trend ?? [];
  const activeMetric = trendMetrics.find(m => m.key === trendMetric) ?? trendMetrics[0];
  const metricValues = trend.map(row => row[trendMetric]);
  const metricTotal = metricValues.reduce((sum, v) => sum + v, 0);
  const metricPeak = metricValues.length ? Math.max(...metricValues) : 0;
  const metricAvg = trend.length ? metricTotal / trend.length : 0;
  const maxBar = Math.max(1, metricPeak);

  const tableTotals = trend.reduce(
    (acc, row) => ({
      visits: acc.visits + row.visits,
      starts: acc.starts + row.starts,
      accounts: acc.accounts + row.accounts,
      published: acc.published + row.published,
      shares: acc.shares + row.shares,
      paid: acc.paid + row.paid,
    }),
    { visits: 0, starts: 0, accounts: 0, published: 0, shares: 0, paid: 0 },
  );

  return (
    <section aria-labelledby="analytics-title" className="grid min-w-0 gap-4 sm:gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 id="analytics-title" className="m-0 font-display text-2xl text-ink sm:text-3xl">
            Dashboard de conversão
          </h2>
          <p className="mb-0 mt-1 text-sm text-muted">
            Visão geral de aquisição, ativação e receita no período selecionado.
          </p>
        </div>
        <div
          className="inline-flex w-full rounded-xl border border-line bg-surface p-1 sm:w-auto"
          role="group"
          aria-label="Período de análise"
        >
          {[7, 30, 90].map(period => (
            <button
              key={period}
              type="button"
              aria-pressed={days === period}
              className={`min-h-9 flex-1 rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-none sm:text-sm ${
                days === period ? "bg-primary text-white shadow-sm" : "text-muted hover:text-ink"
              }`}
              onClick={() => setDays(period)}
            >
              {period}d
            </button>
          ))}
        </div>
      </div>

      {report.isPending ? (
        <p role="status" className="rounded-2xl border border-line bg-surface p-6 text-muted">
          Carregando indicadores…
        </p>
      ) : report.isError ? (
        <div role="alert" className="rounded-2xl border border-line bg-surface p-6">
          <p className="mt-0">Não foi possível consultar os indicadores.</p>
          <button type="button" className={buttonClasses.secondary.md} onClick={() => void report.refetch()}>
            Tentar novamente
          </button>
        </div>
      ) : data && (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            {[
              { label: "Visitantes únicos", value: number.format(visitors), icon: Users, hint: `Coorte de ${days} dias` },
              { label: "Publicação / visita", value: percent(data.funnel.published ?? 0, visitors), icon: Globe, hint: `${number.format(data.funnel.published ?? 0)} publicados` },
              { label: "Assinatura / visita", value: percent(data.funnel.paid ?? 0, visitors), icon: CreditCard, hint: `${number.format(data.funnel.paid ?? 0)} pagantes` },
              {
                label: "Tempo até publicar",
                value: data.funnel.hours_to_publish == null ? "—" : `${number.format(data.funnel.hours_to_publish)} h`,
                icon: Clock,
                hint: "Média da coorte",
              },
            ].map(card => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="m-0 text-xs font-medium text-muted sm:text-sm">{card.label}</p>
                    <span className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:inline-flex">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mb-0 mt-2 text-2xl font-bold tabular-nums text-ink sm:text-3xl">{card.value}</p>
                  <p className="mb-0 mt-1 text-[11px] text-muted tabular-nums sm:text-xs">{card.hint}</p>
                </div>
              );
            })}
          </div>

          {bottleneck && (
            <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-warning/30 bg-accent/15 p-4">
              <AlertTriangle size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-warning" />
              <div className="min-w-0">
                <p className="m-0 text-sm font-semibold text-ink">
                  Principal gargalo: {bottleneck.fromLabel} → {bottleneck.toLabel}
                </p>
                <p className="mb-0 mt-0.5 text-sm text-muted">
                  Apenas <strong className="tabular-nums text-ink">{percent(bottleneck.to, bottleneck.from)}</strong> avançam ({number.format(bottleneck.to)} de {number.format(bottleneck.from)}).
                </p>
              </div>
            </div>
          )}

          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-5">
            <div className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
              <div className="flex flex-col gap-3">
                <div>
                  <h3 className="m-0 flex items-center gap-2 font-display text-xl text-ink sm:text-2xl">
                    <TrendingUp size={20} aria-hidden="true" className="text-primary" />
                    Tendência diária
                  </h3>
                  <p className="mb-0 mt-1 text-xs text-muted sm:text-sm">
                    <strong className="text-ink">{activeMetric.label}:</strong> {activeMetric.description}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Métrica do gráfico">
                  {trendMetrics.map(m => (
                    <button
                      key={m.key}
                      type="button"
                      aria-pressed={trendMetric === m.key}
                      className={`min-h-8 rounded-full px-3 text-xs font-semibold transition-colors ${
                        trendMetric === m.key
                          ? "bg-primary text-white"
                          : "bg-canvas text-muted hover:text-ink"
                      }`}
                      onClick={() => setTrendMetric(m.key)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {trend.length ? (
                <>
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3 text-center">
                    <div>
                      <p className="m-0 text-[11px] text-muted">Total</p>
                      <p className="mb-0 mt-0.5 text-base font-bold tabular-nums text-ink sm:text-lg">{number.format(metricTotal)}</p>
                    </div>
                    <div className="border-x border-line">
                      <p className="m-0 text-[11px] text-muted">Média/dia</p>
                      <p className="mb-0 mt-0.5 text-base font-bold tabular-nums text-ink sm:text-lg">
                        {metricAvg.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[11px] text-muted">Pico</p>
                      <p className="mb-0 mt-0.5 text-base font-bold tabular-nums text-primary sm:text-lg">{number.format(metricPeak)}</p>
                    </div>
                  </div>

                  <div className="-mx-4 mt-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                    <div className="relative flex h-48 min-w-[20rem] items-end gap-1.5 border-b border-line pb-1 sm:gap-2">
                      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/4 border-t border-dashed border-line/70" />
                      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line/70" />
                      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-3/4 border-t border-dashed border-line/70" />
                      {trend.map(row => {
                        const val = row[trendMetric];
                        const heightPct = Math.max(val > 0 ? 7 : 2, (val / maxBar) * 100);
                        const shortDay = row.day.slice(8, 10) + "/" + row.day.slice(5, 7);
                        return (
                          <div
                            key={row.day}
                            className="group relative z-10 flex h-full min-w-6 flex-1 flex-col items-center justify-end gap-1"
                            title={`${shortDay}: ${number.format(val)}`}
                          >
                            <span className="text-[10px] font-semibold tabular-nums text-muted group-hover:text-ink">
                              {val > 0 ? val : ""}
                            </span>
                            <div
                              className={`w-full max-w-10 rounded-t-md transition-all ${
                                val > 0 ? "bg-primary group-hover:bg-primary/80" : "bg-line/70"
                              }`}
                              style={{ height: `${Math.round((heightPct / 100) * 160)}px` }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-1.5 flex min-w-[20rem] gap-1.5 sm:gap-2">
                      {trend.map((row, idx) => {
                        const showLabel =
                          trend.length <= 10 ||
                          idx === 0 ||
                          idx === trend.length - 1 ||
                          idx % Math.ceil(trend.length / 6) === 0;
                        const shortDay = row.day.slice(8, 10) + "/" + row.day.slice(5, 7);
                        return (
                          <div key={row.day} className="min-w-6 flex-1 text-center text-[10px] tabular-nums text-muted">
                            {showLabel ? shortDay : ""}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <p className="mb-0 mt-6 rounded-xl bg-canvas p-5 text-center text-sm text-muted">
                  Ainda não há eventos registrados neste período.
                </p>
              )}
            </div>

            <div className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="m-0 font-display text-xl text-ink sm:text-2xl">Funil de conversão</h3>
                  <p className="mb-0 mt-1 text-xs text-muted sm:text-sm">
                    {showAllStages ? "Todas as 12 etapas." : "5 etapas principais."}
                  </p>
                </div>
                <button
                  type="button"
                  className={buttonClasses.ghost.sm}
                  onClick={() => setShowAllStages(prev => !prev)}
                  aria-expanded={showAllStages}
                >
                  {showAllStages ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                  {showAllStages ? "Resumo" : "Ver 12"}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block size-2 rounded-full bg-canvas ring-1 ring-line" aria-hidden="true" />
                  % do total de visitantes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block size-2 rounded-full bg-primary/40" aria-hidden="true" />
                  % que avançou da etapa anterior
                </span>
              </div>

              <div className="mt-4 grid gap-3.5">
                {displayedStages.map(([key, label], index) => {
                  const value = data.funnel[key] ?? 0;
                  const prevKey = index > 0 ? displayedStages[index - 1][0] : null;
                  const prevValue = prevKey ? (data.funnel[prevKey] ?? 0) : 0;
                  const showStepRate = prevKey && prevKey !== "visitors" && prevValue > 0;
                  return (
                    <div key={key} className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-sm">
                        <span className="font-semibold text-ink">{label}</span>
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <span className="text-xs font-bold text-ink">{number.format(value)}</span>
                          <span
                            title="Percentual sobre o total de visitantes únicos"
                            className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted"
                          >
                            {percent(value, visitors)}
                          </span>
                          {showStepRate && (
                            <span
                              title="Percentual que avançou em relação à etapa anterior"
                              className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary"
                            >
                              {percent(value, prevValue)} da ant.
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/70" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${visitors ? Math.min(100, value / visitors * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
            {[
              { label: "Contas criadas", value: number.format(data.totals.accounts), hint: "Total no período" },
              { label: "Sites publicados", value: number.format(data.totals.published), hint: `${percent(data.totals.published, data.totals.accounts)} das contas` },
              { label: "Assinaturas", value: number.format(data.totals.paid), hint: `${percent(data.totals.paid, data.totals.published)} dos publicados` },
              { label: "Cadastro sem conta", value: number.format(data.funnel.abandoned_signup ?? 0), hint: "Em aberto na coorte" },
              { label: "Em preparação", value: number.format(data.funnel.unpublished ?? 0), hint: "Ainda não publicadas" },
            ].map(item => (
              <div key={item.label} className="min-w-0 rounded-2xl border border-line bg-surface p-3.5 sm:p-4">
                <p className="m-0 text-xs font-medium text-muted">{item.label}</p>
                <p className="mb-0 mt-1.5 text-xl font-bold tabular-nums text-ink sm:text-2xl">{item.value}</p>
                <p className="mb-0 mt-0.5 text-[11px] text-muted tabular-nums">{item.hint}</p>
              </div>
            ))}
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="border-b border-line bg-canvas/40 px-4 py-3 sm:px-6 sm:py-4">
              <h3 className="m-0 font-display text-lg text-ink sm:text-xl">De onde vêm os cadastros</h3>
              <p className="mb-0 mt-0.5 text-xs text-muted">
                Origem da primeira visita registrada (Google, redes sociais, campanhas UTM ou link direto).
              </p>
            </div>
            {data.origins && data.origins.length ? (
              <div className="divide-y divide-line">
                {data.origins.map(row => {
                  const maxOrigins = Math.max(1, ...data.origins!.map(o => o.visitors));
                  const widthPct = Math.min(100, (row.visitors / maxOrigins) * 100);
                  return (
                    <div key={row.channel} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate font-semibold text-ink">{formatOriginLabel(row.channel)}</span>
                          <span className="shrink-0 text-xs tabular-nums text-muted sm:hidden">
                            {number.format(row.visitors)} vis.
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/70" aria-hidden="true">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${widthPct}%` }} />
                        </div>
                      </div>
                      <div className="hidden items-center gap-4 text-right text-xs tabular-nums text-muted sm:flex">
                        <div>
                          <span className="block font-bold text-ink">{number.format(row.visitors)}</span>
                          <span>visitantes</span>
                        </div>
                        <div>
                          <span className="block font-bold text-ink">{number.format(row.starts)}</span>
                          <span>iniciaram</span>
                        </div>
                        <div>
                          <span className="block font-bold text-primary">{number.format(row.accounts)}</span>
                          <span>contas</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="m-0 p-5 text-sm text-muted">
                As origens aparecerão automaticamente conforme novos visitantes acessarem a plataforma.
              </p>
            )}
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="flex items-center justify-between gap-3 border-b border-line bg-canvas/40 px-4 py-3 sm:px-6 sm:py-4">
              <div>
                <h3 className="m-0 font-display text-lg text-ink sm:text-xl">Detalhamento diário</h3>
                <p className="mb-0 mt-0.5 text-xs text-muted">Histórico completo com totais do período.</p>
              </div>
              <button
                type="button"
                className={buttonClasses.ghost.sm}
                onClick={() => setShowTable(prev => !prev)}
                aria-expanded={showTable}
              >
                {showTable ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                {showTable ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            {showTable && (trend.length ? (
              <div className="max-h-96 overflow-auto">
                <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-surface text-xs uppercase tracking-wide text-muted shadow-[0_1px_0_var(--color-line)]">
                    <tr>
                      {["Data", "Visitas", "Inícios", "Contas", "Publicações", "Compart.", "Assinaturas"].map((label, idx) => (
                        <th key={label} className={`whitespace-nowrap px-4 py-3 font-semibold ${idx > 0 ? "text-right" : ""}`}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {[...trend].reverse().map(row => (
                      <tr key={row.day} className="transition-colors hover:bg-canvas/60">
                        <td className="whitespace-nowrap px-4 py-2.5 font-medium tabular-nums text-ink">
                          {row.day.split("-").reverse().join("/")}
                        </td>
                        {(["visits", "starts", "accounts", "published", "shares", "paid"] as const).map(key => (
                          <td key={key} className={`px-4 py-2.5 text-right tabular-nums ${row[key] > 0 ? "text-ink" : "text-muted/60"}`}>
                            {row[key]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-line bg-canvas/60 font-bold text-ink">
                    <tr>
                      <td className="px-4 py-3">Total</td>
                      {(["visits", "starts", "accounts", "published", "shares", "paid"] as const).map(key => (
                        <td key={key} className="px-4 py-3 text-right tabular-nums">
                          {number.format(tableTotals[key])}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <p className="m-0 p-5 text-sm text-muted">Ainda não há eventos registrados neste período.</p>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
