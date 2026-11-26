import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatWallDate } from '../../../shared/lib/parishTime';
import { buttonClasses } from '../../../shared/styles/controls';
import type { AgendaOverview } from './agendaOverview';
import { DashboardAgendaRow } from './DashboardAgendaRow';

type Props = { overview: AgendaOverview; wallNowMs: number; loading: boolean; error: boolean; onRetry: () => void; agendaHref: string; base: string };

export function TodayAgenda({ overview, wallNowMs, loading, error, onRetry, agendaHref, base }: Props) {
  const [showFinished, setShowFinished] = useState(false);
  const finished = overview.today.filter(item => item.state === 'finished');
  const collapsible = overview.hasPendingToday && finished.length > 0;
  const visible = collapsible && !showFinished ? overview.today.filter(item => item.state !== 'finished') : overview.today;
  const remaining = overview.today.filter(item => item.state !== 'finished').length;
  return <section aria-labelledby="today-title" className="min-w-0">
    <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
      <div className="min-w-0"><h2 id="today-title" className="m-0 font-display text-2xl font-medium">Hoje</h2><p className="mb-0 mt-1 text-sm text-muted first-letter:uppercase"><span className="sm:hidden">{formatWallDate(wallNowMs, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(' de ', ' ')}</span><span className="hidden sm:inline">{formatWallDate(wallNowMs, { weekday: 'long', day: 'numeric', month: 'long' })}</span></p></div>
      <Link to={agendaHref} className={`${buttonClasses.ghost.md} -mr-3 shrink-0`}>Ver agenda<ChevronRight size={16} aria-hidden="true" /></Link>
    </div>
    {loading ? <p role="status" className="py-5 text-sm text-muted">Carregando programação…</p> : error ? <div role="alert" className="py-4"><p className="m-0 text-sm text-muted">Não foi possível atualizar a programação.</p><button type="button" onClick={onRetry} className={`${buttonClasses.secondary.md} mt-3`}>Tentar novamente</button></div> : <>
      {overview.today.length ? <>
        <p className="mb-1 mt-3 text-sm text-muted">{remaining ? `${remaining} ${remaining === 1 ? 'atividade em andamento ou por vir' : 'atividades em andamento ou por vir'}` : 'As atividades de hoje já terminaram.'}</p>
        {collapsible ? <button type="button" aria-expanded={showFinished} onClick={() => setShowFinished(!showFinished)} className={`${buttonClasses.ghost.md} -ml-3 text-sm`}>{showFinished ? 'Ocultar encerrados' : `Ver ${finished.length} ${finished.length === 1 ? 'atividade encerrada' : 'atividades encerradas'}`}<ChevronRight size={15} aria-hidden="true" className={showFinished ? 'rotate-90' : ''} /></button> : null}
        <ul aria-label="Programação de hoje" className="m-0 list-none divide-y divide-line p-0">{visible.slice(0, 5).map(item => <DashboardAgendaRow key={item.event.occurrenceId} item={item} base={base} todayKey={overview.todayKey} />)}</ul>
        {visible.length > 5 ? <Link to={agendaHref} className={`${buttonClasses.ghost.md} mt-2`}>Ver todas as {visible.length} atividades<ChevronRight size={16} aria-hidden="true" /></Link> : null}
      </> : <div className="py-5"><p className="m-0 text-sm text-muted">Nenhuma atividade cadastrada para hoje.</p><Link to={`${agendaHref}&action=new`} className={`${buttonClasses.ghost.md} -ml-3 mt-2`}><Plus size={16} aria-hidden="true" />Cadastrar atividade</Link></div>}
    </>}
  </section>;
}

export function UpcomingAgenda({ overview, base, loading, error, onRetry, days }: {
  overview: AgendaOverview; base: string; loading: boolean; error: boolean; onRetry: () => void; days: number;
}) {
  return <section aria-labelledby="upcoming-title" className="min-w-0 border-t border-line pt-5">
    <h2 id="upcoming-title" className="m-0 font-display text-xl font-medium">Próximos dias</h2>
    <p className="mb-3 mt-1 text-sm text-muted">Prepare a programação dos próximos {days} dias.</p>
    {loading ? <p role="status" className="text-sm text-muted">Carregando próximos compromissos…</p> : error ? <div><p className="text-sm text-muted">Os próximos compromissos estão indisponíveis.</p><button type="button" onClick={onRetry} className={buttonClasses.ghost.md}>Tentar novamente</button></div> : overview.upcoming.length ? <ul aria-label="Próximos compromissos" className="m-0 list-none divide-y divide-line p-0">{overview.upcoming.map(item => <DashboardAgendaRow key={item.event.occurrenceId} item={item} base={base} todayKey={overview.todayKey} showDate />)}</ul> : <div><p className="text-sm text-muted">Nenhum compromisso cadastrado nesse período.</p><Link to={`${base}/calendario?date=${overview.todayKey}&action=new`} className={`${buttonClasses.ghost.md} -ml-3`}>Planejar uma atividade<ChevronRight size={16} aria-hidden="true" /></Link></div>}
  </section>;
}
