import { ChevronRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { classNames } from '../../../shared/lib/classNames';
import { formatWallDate, shiftDateKey } from '../../../shared/lib/parishTime';
import type { OverviewEvent } from './agendaOverview';
import { dashboardEventHref } from './dashboardLinks';

export function DashboardAgendaRow({ item, base, todayKey, showDate = false }: {
  item: OverviewEvent; base: string; todayKey: string; showDate?: boolean;
}) {
  const { event, state, startLabel, endLabel, allDay, carryOver } = item;
  const finished = state === 'finished';
  const day = item.dayKey === shiftDateKey(todayKey, 1) ? 'Amanhã' : formatWallDate(item.startMs, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(' de ', ' ');
  return <li className="@container/agenda-row">
    <Link to={dashboardEventHref(base, item)} className={classNames(
      'group -mx-2 grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 rounded-lg px-2 py-3 transition-colors hover:bg-selection/50 motion-reduce:transition-none @md/agenda-row:grid-cols-[6rem_minmax(0,1fr)_auto]',
      state === 'now' && 'bg-selection/40',
    )}>
      <span className="flex flex-wrap items-baseline gap-x-2 tabular-nums @md/agenda-row:row-span-2 @md/agenda-row:flex-col">
        {showDate ? <span className="w-full text-sm font-semibold text-primary first-letter:uppercase">{day}</span> : null}
        <time dateTime={event.start} className={`text-sm font-semibold leading-6 ${finished ? 'text-muted' : 'text-ink'}`}>{allDay ? 'Dia inteiro' : carryOver ? 'Desde ontem' : startLabel}</time>
        {!allDay && endLabel ? <span className="text-sm leading-5 text-muted">até {endLabel}</span> : null}
      </span>
      <span className="col-start-2 row-start-1 flex items-center gap-1 pt-0.5 @md/agenda-row:col-start-3 @md/agenda-row:row-span-2">
        {state === 'now' ? <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-ink">Agora</span> : state === 'next' ? <span className="rounded-full bg-selection px-2 py-0.5 text-xs font-semibold text-primary">Próximo</span> : finished ? <span className="text-xs text-muted">Encerrado</span> : <span className="sr-only">{allDay ? 'Dia inteiro' : 'Mais tarde'}</span>}
        <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
      </span>
      <span className="col-span-2 min-w-0 @md/agenda-row:col-span-1 @md/agenda-row:col-start-2 @md/agenda-row:row-start-1">
        <strong className={`block text-base font-semibold leading-6 [overflow-wrap:anywhere] group-hover:text-primary ${finished ? 'text-muted' : 'text-ink'}`}>{event.title?.trim() || 'Sem título'}</strong>
        <span className={`mt-1 flex items-start gap-1.5 text-sm leading-5 [overflow-wrap:anywhere] ${event.location?.trim() ? 'text-muted' : 'text-warning'}`}><MapPin size={14} aria-hidden="true" className="mt-0.5 shrink-0" /><span>{event.location?.trim() || 'Local a definir'}</span></span>
      </span>
    </Link>
  </li>;
}
