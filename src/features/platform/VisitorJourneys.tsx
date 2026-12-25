import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronDown, UserRound, X } from "lucide-react";
import { apiFetch } from "../../shared/api/http";
import { buttonClasses } from "../../shared/styles/controls";
import { countLabel, dateTime, deviceLabels, nf, trafficOriginLabel, type Journey, type Scope } from "./trafficPresentation";

type VisitorPage = { page: number; pageSize: number; total: number; journeys: Journey[] };
type Filter = "all" | "new" | "returning" | "started";
type Context = { days: number; scope: Scope; origins: string[] };
const field = "min-h-11 min-w-0 w-full rounded-xl border border-control-border bg-surface px-3 text-sm text-ink";

function VisitorList({ rows }: { rows: Journey[] }) {
  return (
    <div className="divide-y divide-line">
      {rows.map(row => (
        <details key={row.number} className="group py-1">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-lg text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-selection text-primary"><UserRound aria-hidden="true" size={17}/></span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">Visitante {nf.format(row.number)}</span>
              <span className="block break-words text-xs text-muted">{row.returning ? "Recorrente" : "Novo"} · {trafficOriginLabel(row.channel)}</span>
              <span className="block text-[11px] tabular-nums text-muted">Última atividade: {dateTime(row.lastActivity ?? row.lastView)}</span>
            </span>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">{countLabel(row.views,"acesso","acessos")}</span>
            <ChevronDown aria-hidden="true" size={16} className="shrink-0 text-muted group-open:rotate-180"/>
          </summary>
          <div className="grid gap-1 pb-3 pl-12 text-xs text-muted sm:grid-cols-2">
            <span>Primeira visita no período: {dateTime(row.firstView)}</span>
            <span>Última visita no período: {dateTime(row.lastView)}</span>
            <span>{countLabel(row.starts,"início de cadastro","inícios de cadastro")} · {countLabel(row.interactions,"interação","interações")}</span>
            <span>Dispositivo: {deviceLabels[row.device] ?? "Não registrado"}</span>
          </div>
        </details>
      ))}
    </div>
  );
}

function VisitorDetail({ days, scope, origins, onClose }: Context & { onClose: () => void }) {
  const [page,setPage] = useState(1);
  const [filter,setFilter] = useState<Filter>("all");
  const [origin,setOrigin] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const query = useQuery({
    queryKey: ["platform-traffic-visitors",days,scope,page,filter,origin],
    queryFn: ({signal}) => {
      const params = new URLSearchParams({days:String(days),scope,page:String(page),filter});
      if(origin) params.set("origin",origin);
      return apiFetch<VisitorPage>(`/api/v1/platform/analytics/traffic/visitors?${params}`,{signal});
    },
    retry:false,
    gcTime:0,
  });
  const report = query.data;
  const pages = Math.max(1,Math.ceil((report?.total ?? 0)/(report?.pageSize ?? 15)));
  useEffect(()=>{
    const el=dialog.current;
    if(!el) return;
    const previousFocus=document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow=document.body.style.overflow;
    el.showModal();
    document.body.style.overflow="hidden";
    closeButton.current?.focus();
    return ()=>{
      if(el.open) el.close();
      document.body.style.overflow=previousOverflow;
      previousFocus?.focus({preventScroll:true});
    };
  },[]);
  const changePage = (next: number) => { setPage(next); if(list.current) list.current.scrollTop=0; };
  return (
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={event=>{event.preventDefault();onClose();}}
      className="fixed inset-0 m-0 h-dvh max-h-dvh w-full max-w-none overflow-hidden border-0 bg-surface p-0 text-ink backdrop:bg-black/40 open:flex flex-col md:m-auto md:h-[min(760px,92dvh)] md:w-[min(760px,calc(100%-2rem))] md:rounded-2xl md:shadow-xl">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-6 md:pt-5">
        <div className="min-w-0">
          <h2 id={titleId} className="m-0 font-display text-2xl text-ink">Jornada dos visitantes</h2>
          <p className="mb-0 mt-1 text-sm text-muted">{days===1 ? "Hoje" : `Últimos ${days} dias`} · dados por navegador, sem identificação pessoal.</p>
        </div>
        <button ref={closeButton} type="button" aria-label="Fechar detalhamento" onClick={onClose} className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink hover:bg-selection focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"><X aria-hidden="true" size={20}/></button>
      </header>
      <div className="shrink-0 border-b border-line px-4 py-3 md:px-6">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="grid min-w-0 gap-1 text-xs font-semibold text-muted">Tipo de visitante
            <select aria-label="Tipo de visitante" value={filter} className={field} onChange={e=>{setFilter(e.target.value as Filter);changePage(1);}}>
              <option value="all">Todos os visitantes</option><option value="new">Novos</option><option value="returning">Recorrentes</option><option value="started">Iniciaram cadastro</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-semibold text-muted">Origem
            <select aria-label="Origem" value={origin} className={field} onChange={e=>{setOrigin(e.target.value);changePage(1);}}>
              <option value="">Todas as origens</option>
              {origins.map(channel=><option key={channel} value={channel}>{trafficOriginLabel(channel)}</option>)}
            </select>
          </label>
        </div>
        <p aria-live="polite" className="mb-0 mt-3 text-xs text-muted">{report ? `${countLabel(report.total,"visitante encontrado","visitantes encontrados")} · mais recentes primeiro` : "Mais recentes primeiro"}</p>
      </div>
      <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2 md:px-6">
        {query.isPending ? <p role="status" className="py-5 text-sm text-muted">Carregando visitantes…</p> :
          query.isError ? <div role="alert" className="py-5">
            <p className="mt-0 text-sm text-muted">Não foi possível consultar os visitantes.</p>
            <button type="button" className={buttonClasses.secondary.md} onClick={()=>void query.refetch()}>Tentar novamente</button>
          </div> : report && (report.journeys.length ? <VisitorList key={`${page}-${filter}-${origin}`} rows={report.journeys}/> :
            <div className="py-5 text-sm text-muted">
              <p className="mt-0">Nenhum visitante nesta página.</p>
              {filter!=="all"||origin ? <button type="button" className={buttonClasses.secondary.md} onClick={()=>{setOrigin("");setFilter("all");changePage(1);}}>Limpar filtros</button> : null}
            </div>)}
      </div>
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-line px-4 pt-3 pb-[calc(.75rem+env(safe-area-inset-bottom,0px))] md:px-6">
        <button type="button" className={buttonClasses.secondary.md} disabled={page===1||query.isPending} onClick={()=>changePage(page-1)}>Anterior</button>
        <span className="text-center text-xs tabular-nums text-muted">Página {page}{report ? ` de ${pages}` : ""}</span>
        <button type="button" className={buttonClasses.secondary.md} disabled={!report||page>=pages||query.isPending} onClick={()=>changePage(page+1)}>Próxima</button>
      </footer>
    </dialog>
  );
}

export function VisitorJourneys({ journeys, total, days, scope, origins }: Context & { journeys: Journey[]; total: number }) {
  const [open,setOpen] = useState(false);
  const recent=journeys.slice(0,5);
  return (
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-labelledby="traffic-journey-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="traffic-journey-title" className="m-0 font-display text-xl text-ink">Jornada dos visitantes</h3>
        <span className="text-xs tabular-nums text-muted">{countLabel(total,"visitante","visitantes")} no período</span>
      </div>
      <p className="mb-0 mt-1 text-sm text-muted">Últimos registros por navegador, sem identificação pessoal.</p>
      {recent.length===0 ? <p className="mt-4 text-sm text-muted">Nenhuma visita neste período.</p> :
        <div className="mt-2"><VisitorList rows={recent}/></div>}
      {total>0 && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-xs tabular-nums text-muted">Mostrando {Math.min(recent.length,total)} de {nf.format(total)}</span>
        <button type="button" className={buttonClasses.secondary.md} onClick={()=>setOpen(true)}>Ver todos os visitantes <ArrowRight size={15} aria-hidden="true"/></button>
      </div>}
      {open && <VisitorDetail days={days} scope={scope} origins={origins} onClose={()=>setOpen(false)}/>}
    </section>
  );
}
