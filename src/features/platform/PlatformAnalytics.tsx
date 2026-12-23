import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/http";
import { buttonClasses } from "../../shared/styles/controls";

type Report = { days: number; funnel: Record<string, number | null>; totals: Record<string, number>; trend: { day: string; visits: number; starts: number; accounts: number; published: number; shares: number; paid: number }[] };
const stages = [["visitors", "Visitantes únicos"], ["clicked", "Interesse no cadastro"], ["started", "Cadastro iniciado"], ["accounts", "Conta criada"], ["parishes", "Paróquia criada"], ["churches", "Matriz cadastrada"], ["masses", "Missa cadastrada"], ["contacts", "Canal oficial cadastrado"], ["verified", "E-mail confirmado"], ["published", "Site publicado"], ["shared", "Compartilhamento iniciado"], ["paid", "Assinatura confirmada"]] as const;
const number = new Intl.NumberFormat("pt-BR");
const percent = (value: number, total: number) => total ? `${(value / total * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—";

export function PlatformAnalytics() {
  const [days, setDays] = useState(30);
  const report = useQuery({ queryKey: ["platform-analytics", days], queryFn: ({ signal }) => apiFetch<Report>(`/api/v1/platform/analytics?days=${days}`, { signal }), retry: false, gcTime: 0 });
  const data = report.data;
  const visitors = data?.funnel.visitors ?? 0;
  return <section aria-labelledby="analytics-title" className="mb-10 grid gap-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><h2 id="analytics-title" className="m-0 font-display text-2xl text-ink sm:text-3xl">Analytics e conversão</h2><p className="mb-0 mt-1 text-sm text-muted">Acompanhe a jornada de aquisição e publicação da plataforma.</p></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Período de análise">{[7,30,90].map(period => <button key={period} type="button" aria-pressed={days === period} className={days === period ? buttonClasses.primary.sm : buttonClasses.secondary.sm} onClick={() => setDays(period)}>{period} dias</button>)}</div>
    </div>
    {report.isPending ? <p role="status" className="rounded-xl border border-line bg-surface p-5 text-muted">Carregando indicadores…</p> : report.isError ? <div role="alert" className="rounded-xl border border-line bg-surface p-5"><p>Não foi possível consultar os indicadores.</p><button type="button" className={buttonClasses.secondary.md} onClick={() => void report.refetch()}>Tentar novamente</button></div> : data && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Visitantes da coorte", number.format(visitors)], ["Publicação / visita", percent(data.funnel.published ?? 0, visitors)], ["Assinatura / visita", percent(data.funnel.paid ?? 0, visitors)], ["Tempo médio até publicação", data.funnel.hours_to_publish == null ? "—" : `${number.format(data.funnel.hours_to_publish)} h`]].map(([label,value]) => <div key={label} className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5"><p className="m-0 text-xs text-muted sm:text-sm">{label}</p><p className="mb-0 mt-2 text-2xl font-bold tabular-nums text-primary sm:text-3xl">{value}</p></div>)}
      </div>
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6">
        <h3 className="m-0 font-display text-2xl">Funil de aquisição e ativação</h3><p className="mb-5 mt-2 text-sm leading-6 text-muted">Coorte de primeiras visitas no período. Contagens únicas por visitante, conta ou paróquia. Etapas opcionais e assinatura podem ocorrer em ordens diferentes. Os percentuais usam visitantes como denominador.</p>
        <div className="grid gap-4">{stages.map(([key,label]) => { const value = data.funnel[key] ?? 0; return <div key={key}><div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{label}</span><span className="tabular-nums text-muted">{number.format(value)} · {percent(value, visitors)}</span></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-line" aria-hidden="true"><div className="h-full rounded-full bg-primary" style={{ width: `${visitors ? Math.min(100, value / visitors * 100) : 0}%` }}/></div></div>; })}</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-line bg-surface p-4"><p className="m-0 text-sm font-semibold">Cadastro iniciado, sem conta</p><p className="mb-0 mt-2 text-2xl font-bold tabular-nums">{number.format(data.funnel.abandoned_signup ?? 0)}</p><p className="mb-0 mt-1 text-xs text-muted">Visitantes da coorte com cadastro em aberto.</p></div><div className="rounded-xl border border-line bg-surface p-4"><p className="m-0 text-sm font-semibold">Paróquias ainda em preparação</p><p className="mb-0 mt-2 text-2xl font-bold tabular-nums">{number.format(data.funnel.unpublished ?? 0)}</p><p className="mb-0 mt-1 text-xs text-muted">Paróquias da coorte que ainda não foram publicadas.</p></div></div>
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6"><h3 className="m-0 font-display text-2xl">Resultados gerais no período</h3><p className="mt-2 text-sm text-muted">Inclui contas e paróquias sem visita identificada. Assinaturas são registradas quando o pagamento ativa a assinatura.</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{[["Contas criadas",data.totals.accounts],["Sites publicados",data.totals.published],["Primeiras assinaturas confirmadas",data.totals.paid]].map(([label,value]) => <div key={label} className="rounded-xl bg-canvas p-4"><p className="m-0 text-sm text-muted">{label}</p><p className="mb-0 mt-2 text-2xl font-bold text-primary">{value}</p></div>)}</div></div>
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6"><h3 className="m-0 font-display text-2xl">Atividade diária</h3><p className="mb-4 mt-2 text-sm text-muted">Eventos registrados por dia, incluindo visitas repetidas.</p>{data.trend.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-line">{["Data","Visitas","Inícios","Contas","Publicações","Compartilhamentos","Assinaturas"].map(label => <th key={label} className="p-2">{label}</th>)}</tr></thead><tbody>{[...data.trend].reverse().map(row => <tr key={row.day} className="border-b border-line"><td className="whitespace-nowrap p-2">{row.day.split("-").reverse().join("/")}</td>{(["visits","starts","accounts","published","shares","paid"] as const).map(key => <td key={key} className="p-2 tabular-nums">{row[key]}</td>)}</tr>)}</tbody></table></div> : <p className="text-sm text-muted">Ainda não há eventos registrados neste período.</p>}</div>
    </>}
  </section>;
}
