import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ChevronDown, Clock, Eye, Globe, MousePointerClick, UserRound, Users } from "lucide-react";
import { apiFetch } from "../../shared/api/http";
import { isInternalTraffic, setInternalTraffic } from "../../shared/lib/analyticsTraffic";
import { buttonClasses } from "../../shared/styles/controls";

export type Scope = "unmarked" | "all" | "marked";
type Bucket = { bucket: string; views: number; visitors: number; starts: number; interactions: number };
type Journey = { number: number; views: number; starts: number; interactions: number; returning: boolean; device: string; channel: string; firstView: string; lastView: string };
type TrafficReport = {
  days: number; scope: Scope; page: number; pageSize: number;
  summary: { views: number; visitors: number; newVisitors: number; returningVisitors: number; signupStarts: number; signupVisitors: number; markedViews: number };
  timeline: Bucket[];
  origins: { channel: string; visitors: number; views: number; started: number; accounts: number; published: number; paid: number }[];
  devices: { device: string; visitors: number }[];
  journeys: Journey[];
};

const nf = new Intl.NumberFormat("pt-BR");
const originLabels: Record<string, string> = { direct: "Direto ou origem não identificada", google: "Google", bing: "Bing", facebook: "Facebook", instagram: "Instagram", whatsapp: "WhatsApp", youtube: "YouTube", other: "Outras origens" };
function trafficOriginLabel(channel: string) {
  if (channel.startsWith("utm:dot_validacao_")) return "Teste de validação";
  return originLabels[channel] ?? (channel.startsWith("utm:") ? `Campanha: ${channel.slice(4)}` : channel);
}
const deviceLabels: Record<string,string> = { mobile: "Celular", tablet: "Tablet", desktop: "Computador", unknown: "Não registrado" };
const countLabel = (value: number, singular: string, plural: string) => `${nf.format(value)} ${value === 1 ? singular : plural}`;
const shortDate = (date: string) => date.slice(8,10) + "/" + date.slice(5,7);
const dateTime = (date: string) => shortDate(date) + " às " + date.slice(11);
const bucketLabel = (bucket: string, days: number) => days === 1 ? bucket : shortDate(bucket);
const section = "min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5";
const title = "m-0 font-display text-xl text-ink";
const muted = "m-0 mt-1 text-sm text-muted";

export function PlatformTraffic({ onPeriodChange, onScopeChange }: { onPeriodChange?: (days: number) => void; onScopeChange?: (scope: Scope) => void }) {
  const [days, setDays] = useState(1);
  const [scope, setScope] = useState<Scope>("unmarked");
  const [page, setPage] = useState(1);
  const [selectedBucket, setSelectedBucket] = useState<string>();
  const [showAll, setShowAll] = useState(false);
  const [internal, setInternal] = useState(isInternalTraffic);
  const [storageError, setStorageError] = useState(false);
  const report = useQuery({
    queryKey: ["platform-traffic", days, scope, page],
    queryFn: ({ signal }) => apiFetch<TrafficReport>(`/api/v1/platform/analytics/traffic?days=${days}&scope=${scope}&page=${page}`, { signal }),
    retry: false,
    gcTime: 0,
  });
  const data = report.data;
  const selected = data?.timeline.find(row => row.bucket === selectedBucket);
  const reset = () => { setPage(1); setSelectedBucket(undefined); setShowAll(false); };

  return (
    <section aria-labelledby="traffic-title" className="grid min-w-0 gap-3 sm:gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="traffic-title" className="m-0 font-display text-2xl text-ink sm:text-3xl">Acessos e visitantes</h2>
          <p className={muted}>Entenda como o site comercial é acessado, por onde e quando.</p>
        </div>
        <div role="group" aria-label="Período dos acessos" className="flex w-full rounded-xl border border-line bg-surface p-1 sm:w-auto">
          {[1,7,30,90].map(period => (
            <button key={period} type="button" aria-pressed={days === period}
              className={`min-h-11 flex-1 rounded-lg px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus ${days === period ? "bg-primary text-white" : "text-muted hover:text-ink"}`}
              onClick={() => { setDays(period); onPeriodChange?.(period); reset(); }}>{period === 1 ? "Hoje" : `${period}d`}</button>
          ))}
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="flex flex-1 flex-col gap-1 text-muted sm:flex-none sm:flex-row sm:items-center">
          Tráfego
          <select className="min-h-11 max-w-full rounded-xl border border-control-border bg-surface px-3 text-ink" value={scope}
            onChange={e => { setScope(e.target.value as Scope); onScopeChange?.(e.target.value as Scope); reset(); }}>
            <option value="unmarked">Excluir testes e acessos internos</option>
            <option value="all">Todos os registros</option>
            <option value="marked">Somente testes e acessos internos</option>
          </select>
        </label>
        {data && <span className="text-xs text-muted">{nf.format(data.summary.markedViews)} visualizações marcadas no período</span>}
      </div>
      {report.isPending ? <p role="status" className={section}>Carregando acessos…</p> :
      report.isError ? <div role="alert" className={section}>
        <p className={muted}>Não foi possível consultar os acessos.</p>
        <button type="button" className={buttonClasses.secondary.md} onClick={() => void report.refetch()}>Tentar novamente</button>
      </div> : data && <>
        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
          {[
            { label:"Visualizações", value:data.summary.views, icon:Eye, hint:"Inclui visitas repetidas" },
            { label:"Visitantes distintos", value:data.summary.visitors, icon:Users, hint:"Por identificador de navegador" },
            { label:"Novos", value:data.summary.newVisitors, icon:UserRound, hint:"Primeira visita registrada no período" },
            { label:"Recorrentes", value:data.summary.returningVisitors, icon:Clock, hint:"Já visitaram antes do período" },
            { label:"Cadastros iniciados", value:data.summary.signupStarts, icon:MousePointerClick, hint:countLabel(data.summary.signupVisitors,"visitante iniciou","visitantes iniciaram") },
          ].map(({label,value,icon:Icon,hint}) => (
            <div key={label} className={`min-w-0 rounded-2xl border border-line bg-surface p-3 sm:p-4 ${label==="Cadastros iniciados" ? "col-span-2 lg:col-span-1" : ""}`}>
              <div className="flex items-center gap-2 text-muted"><Icon size={16} className="shrink-0 text-primary" aria-hidden="true"/><span className="text-xs font-semibold sm:text-sm">{label}</span></div>
              <p className="mb-0 mt-2 text-2xl font-bold tabular-nums text-ink">{nf.format(value)}</p>
              <p className="mb-0 mt-1 text-xs text-muted">{hint}</p>
            </div>
          ))}
        </div>
        <div className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
          <section className={section} aria-labelledby="traffic-time-title">
            <div className="flex items-center gap-2"><Activity size={19} className="text-primary" aria-hidden="true"/><h3 id="traffic-time-title" className={title}>Atividade {days===1 ? "por horário" : "por dia"}</h3></div>
            <p className={muted}>Horário de Fortaleza. Selecione um intervalo para ver detalhes.</p>
            {data.timeline.length===0 ? <p className="mt-5 text-sm text-muted">Nenhuma atividade registrada neste período.</p> : <>
              <div className="mt-4 grid gap-1">
                {(showAll ? data.timeline : data.timeline.slice(-6)).map(row => (
                  <button key={row.bucket} type="button" aria-pressed={selectedBucket===row.bucket} onClick={() => setSelectedBucket(row.bucket)}
                    className={`grid min-h-11 grid-cols-[3.25rem_minmax(0,1fr)_2.25rem] items-center gap-3 rounded-lg px-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus ${selectedBucket===row.bucket ? "bg-selection" : "hover:bg-selection/60"}`}>
                    <span className="tabular-nums text-muted">{bucketLabel(row.bucket,days)}</span>
                    <span className="h-2 rounded-full bg-primary/10"><span aria-hidden="true" className="block h-full rounded-full bg-primary" style={{width:`${row.views/Math.max(1,...data.timeline.map(r=>r.views))*100}%`}}/></span>
                    <span className="text-right font-semibold tabular-nums text-ink">{row.views}</span>
                  </button>
                ))}
              </div>
              {selected && <div aria-live="polite" className="mt-3 rounded-xl border border-line bg-canvas p-3 text-sm">
                <strong>{bucketLabel(selected.bucket,days)}</strong><p className="mb-0 mt-1 text-muted">{countLabel(selected.views,"visualização","visualizações")} · {countLabel(selected.visitors,"visitante","visitantes")} · {countLabel(selected.starts,"início de cadastro","inícios de cadastro")} · {countLabel(selected.interactions,"interação","interações")}</p>
              </div>}
              {data.timeline.length>6 && <button type="button" className="mt-2 min-h-11 text-sm font-semibold text-primary" onClick={() => setShowAll(!showAll)}>{showAll?"Mostrar menos":"Ver todos os intervalos"}</button>}
            </>}
          </section>
          <section className={section} aria-labelledby="traffic-origin-title">
            <div className="flex items-center gap-2"><Globe size={19} className="text-primary" aria-hidden="true"/><h3 id="traffic-origin-title" className={title}>Origem dos visitantes</h3></div>
            <p className={muted}>Primeira visita registrada de cada navegador, não necessariamente a origem de cada acesso.</p>
            {data.origins.length===0 ? <p className="mt-5 text-sm text-muted">Nenhuma origem registrada.</p> : <div className="mt-3 divide-y divide-line">
              {data.origins.map(row => <details key={row.channel} className="group py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-lg py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">
                  <span className="min-w-0 flex-1 break-words font-medium text-ink">{trafficOriginLabel(row.channel)}</span>
                  <span className="shrink-0 tabular-nums text-muted">{countLabel(row.visitors,"visitante","visitantes")}</span><ChevronDown aria-hidden="true" size={16} className="shrink-0 text-muted group-open:rotate-180"/>
                </summary>
                <div className="grid gap-1 pb-3 text-xs text-muted">
                  <span>{nf.format(row.views)} visualizações · {nf.format(row.started)} visitantes iniciaram cadastro no período</span>
                  <span>Jornada vinculada: {nf.format(row.accounts ?? 0)} contas · {nf.format(row.published ?? 0)} sites publicados · {nf.format(row.paid ?? 0)} assinaturas</span>
                  <span className="text-[11px]">Conversões vinculadas ao navegador podem ter ocorrido fora do período.</span>
                </div>
              </details>)}
            </div>}
          </section>
        </div>
        <section className={section} aria-labelledby="traffic-journey-title">
          <h3 id="traffic-journey-title" className={title}>Jornada dos visitantes</h3>
          <p className={muted}>Registros anônimos agrupados por navegador. Um identificador não equivale necessariamente a uma pessoa.</p>
          {data.journeys.length===0 ? <p className="mt-4 text-sm text-muted">Nenhuma visita neste período.</p> :
            <div className="mt-3 divide-y divide-line">
              {data.journeys.map(row => <details key={row.number} className="group py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-lg text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-selection text-primary"><UserRound aria-hidden="true" size={17}/></span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">Visitante {nf.format(row.number)}</span>
                    <span className="block break-words text-xs text-muted">{row.returning ? "Recorrente" : "Novo"} · {trafficOriginLabel(row.channel)}</span></span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">{countLabel(row.views,"acesso","acessos")}</span><ChevronDown aria-hidden="true" size={16} className="shrink-0 text-muted group-open:rotate-180"/>
                </summary>
                <div className="grid gap-1 pb-3 pl-12 text-xs text-muted sm:grid-cols-2">
                  <span>Primeira no período: {dateTime(row.firstView)}</span>
                  <span>Última no período: {dateTime(row.lastView)}</span>
                  <span>{countLabel(row.starts,"início de cadastro","inícios de cadastro")} · {countLabel(row.interactions,"interação","interações")}</span>
                  <span>Dispositivo: {deviceLabels[row.device] ?? "Não registrado"}</span>
                </div>
              </details>)}
            </div>}
          {data.summary.visitors>data.pageSize && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <button className={buttonClasses.secondary.md} disabled={page===1} onClick={()=>setPage(p=>p-1)}>Anterior</button>
            <span className="text-muted">Página {page} de {Math.ceil(data.summary.visitors/data.pageSize)}</span>
            <button className={buttonClasses.secondary.md} disabled={page*data.pageSize>=data.summary.visitors} onClick={()=>setPage(p=>p+1)}>Próxima</button>
          </div>}
        </section>
        <section className={section}>
          <h3 className={title}>Dispositivos e qualidade dos dados</h3>
          <p className={muted}>Dispositivo estimado a partir da coleta nova. Registros antigos continuam como não registrados.</p>
          <div className="mt-3 flex flex-wrap gap-2">{data.devices.map(row=><span key={row.device} className="rounded-lg border border-line px-3 py-2 text-xs text-ink">{deviceLabels[row.device]??"Não registrado"} · {row.visitors}</span>)}</div>
          <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 border-t border-line pt-3 text-sm font-medium">
            <input type="checkbox" checked={internal} onChange={e=>{const enabled=e.target.checked; if(setInternalTraffic(enabled)){setInternal(enabled);setStorageError(false);}else setStorageError(true);}} className="size-5 shrink-0 accent-primary"/>
            Marcar este navegador como uso interno
          </label>
          <p className="mb-0 mt-1 text-xs text-muted">A marcação afeta apenas os próximos eventos deste navegador. Acessos não marcados podem incluir automações ou testes não identificados; nenhum registro é apagado.</p>
          {storageError && <p role="alert" className="text-sm text-danger">Não foi possível salvar a preferência neste navegador.</p>}
        </section>
      </>}
    </section>
  );
}
