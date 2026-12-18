import { CalendarClock, CalendarDays, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatWallDate, shiftDateKey } from '../../../shared/lib/parishTime';
import { buttonClasses } from '../../../shared/styles/controls';
import { AdminSurface } from '../AdminPage';
import type { AgendaOverview, OverviewEvent } from './agendaOverview';
import { dashboardEventHref } from './dashboardLinks';

type Props = {
  overview: AgendaOverview;
  wallNowMs: number;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  agendaHref: string;
  base: string;
};

const eventTypeLabels: Record<string, string> = {
  missa: 'Missa',
  novena: 'Novena',
  reuniao: 'Reunião',
  encontro: 'Encontro',
  adoracao: 'Adoração',
  movimento: 'Movimento',
  outro: 'Evento',
};

export function TodayAgenda({ overview, wallNowMs, loading, error, onRetry, agendaHref, base }: Props) {
  const [showFinished, setShowFinished] = useState(false);
  const finished = overview.today.filter(item => item.state === 'finished');
  const collapsible = overview.hasPendingToday && finished.length > 0;
  const visible = collapsible && !showFinished ? overview.today.filter(item => item.state !== 'finished') : overview.today;
  const remaining = overview.today.filter(item => item.state !== 'finished').length;

  return (
    <AdminSurface labelledBy="today-title">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 pb-3.5">
        <div className="min-w-0">
          <h2 id="today-title" className="m-0 font-display text-2xl font-medium">Agenda de hoje</h2>
          <p className="mb-0 mt-1 text-sm text-muted">
            {loading
              ? 'Carregando programação…'
              : overview.today.length
                ? `${overview.today.length} ${overview.today.length === 1 ? 'atividade programada' : 'atividades programadas'}${remaining && remaining < overview.today.length ? ` · ${remaining} por vir` : ''}`
                : formatWallDate(wallNowMs, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <Link to={agendaHref} className={`${buttonClasses.ghost.sm} -mr-2 shrink-0`}>
          Abrir agenda
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <p role="status" className="mb-0 py-5 text-sm text-muted">Carregando programação…</p>
      ) : error ? (
        <div role="alert" className="py-4">
          <p className="m-0 text-sm text-muted">Não foi possível atualizar a programação.</p>
          <button type="button" onClick={onRetry} className={`${buttonClasses.secondary.md} mt-3`}>
            Tentar novamente
          </button>
        </div>
      ) : overview.today.length ? (
        <div className="mt-2">
          {collapsible ? (
            <button
              type="button"
              aria-expanded={showFinished}
              onClick={() => setShowFinished(!showFinished)}
              className={`${buttonClasses.ghost.sm} -ml-2 mb-1 text-sm`}
            >
              {showFinished
                ? 'Ocultar encerrados'
                : `Ver ${finished.length} ${finished.length === 1 ? 'atividade encerrada' : 'atividades encerradas'}`}
              <ChevronRight
                size={15}
                aria-hidden="true"
                className={showFinished ? 'rotate-90 transition-transform' : 'transition-transform'}
              />
            </button>
          ) : null}
          <ul aria-label="Programação de hoje" className="m-0 list-none divide-y divide-line/60 p-0">
            {visible.slice(0, 6).map(item => (
              <TodayEventRow key={item.event.occurrenceId} item={item} base={base} />
            ))}
          </ul>
          {visible.length > 6 ? (
            <div className="mt-2 border-t border-line/70 pt-2">
              <Link to={agendaHref} className={`${buttonClasses.ghost.md} -ml-3`}>
                Ver todas as {visible.length} atividades
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-selection/60 text-primary" aria-hidden="true">
              <CalendarClock size={18} />
            </span>
            <div>
              <p className="m-0 text-sm font-semibold text-ink">Nenhuma atividade cadastrada para hoje.</p>
              <p className="m-0 mt-0.5 text-sm text-muted">Adicione missas, novenas ou encontros para os fiéis consultarem.</p>
            </div>
          </div>
          <Link to={`${agendaHref}&action=new`} className={`${buttonClasses.secondary.md} shrink-0`}>
            <Plus size={16} aria-hidden="true" />
            Cadastrar atividade
          </Link>
        </div>
      )}
    </AdminSurface>
  );
}

function TodayEventRow({ item, base }: { item: OverviewEvent; base: string }) {
  const { event, state, startLabel, allDay, carryOver } = item;
  const finished = state === 'finished';
  const missingLocation = !event.location?.trim() && !finished;
  const typeLabel = eventTypeLabels[event.type] ?? 'Evento';

  return (
    <li>
      <Link
        to={dashboardEventHref(base, item)}
        className={`group flex min-h-16 touch-manipulation items-center gap-3 rounded-xl px-2.5 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none sm:gap-4 ${
          missingLocation
            ? 'bg-accent/20 hover:bg-accent/30'
            : state === 'now'
              ? 'bg-selection/55 hover:bg-selection/80'
              : 'hover:bg-selection/35'
        }`}
      >
        <time
          dateTime={event.start}
          className={`w-13 shrink-0 text-[15px] font-bold tabular-nums sm:w-16 sm:text-base ${
            finished ? 'text-muted' : state === 'now' ? 'text-primary' : 'text-ink'
          }`}
        >
          {allDay ? 'Dia todo' : carryOver ? 'Ontem' : startLabel}
        </time>
        <div className="min-w-0 flex-1">
          <strong className={`block text-[15px] font-semibold leading-snug [overflow-wrap:anywhere] group-hover:text-primary sm:text-base ${finished ? 'text-muted' : 'text-ink'}`}>
            {event.title?.trim() || 'Sem título'}
          </strong>
          <span className={`mt-0.5 block truncate text-sm ${missingLocation ? 'font-medium text-accent-ink' : 'text-muted'}`}>
            {event.location?.trim() || 'Local não definido'}
          </span>
        </div>
        {missingLocation ? (
          <span className="shrink-0 text-sm font-semibold text-primary">Definir local</span>
        ) : state === 'now' ? (
          <span className="shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-ink">Agora</span>
        ) : state === 'next' ? (
          <span className="shrink-0 rounded-full bg-selection px-2.5 py-0.5 text-xs font-semibold text-primary">Próximo</span>
        ) : finished ? (
          <span className="shrink-0 text-xs font-medium text-muted">Encerrado</span>
        ) : (
          <span className="hidden shrink-0 text-xs font-medium text-muted sm:inline">
            {typeLabel}
          </span>
        )}
      </Link>
    </li>
  );
}

export function UpcomingAgenda({ overview, base, loading, error, onRetry, days }: {
  overview: AgendaOverview;
  base: string;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  days: number;
}) {
  return (
    <AdminSurface labelledBy="upcoming-title">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 pb-3.5">
        <div className="min-w-0">
          <h2 id="upcoming-title" className="m-0 font-display text-xl font-medium">Próximos dias</h2>
          <p className="mb-0 mt-1 text-sm text-muted">Programação dos próximos {days} dias.</p>
        </div>
        <Link to={`${base}/calendario?date=${overview.todayKey}`} className={`${buttonClasses.ghost.sm} -mr-2 shrink-0`}>
          Ver todos
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <p role="status" className="mb-0 py-4 text-sm text-muted">Carregando próximos compromissos…</p>
      ) : error ? (
        <div className="py-4">
          <p className="m-0 text-sm text-muted">Os próximos compromissos estão indisponíveis.</p>
          <button type="button" onClick={onRetry} className={`${buttonClasses.ghost.md} -ml-3 mt-1`}>
            Tentar novamente
          </button>
        </div>
      ) : overview.upcoming.length ? (
        <ul aria-label="Próximos compromissos" className="m-0 mt-1 list-none divide-y divide-line/70 p-0">
          {overview.upcoming.map((item, index) => (
            <UpcomingEventRow
              key={item.event.occurrenceId}
              item={item}
              base={base}
              todayKey={overview.todayKey}
              highlight={index === 0}
            />
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-2 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-selection/60 text-muted" aria-hidden="true">
              <CalendarDays size={18} />
            </span>
            <p className="m-0 text-sm text-muted">Nenhum compromisso cadastrado nesse período.</p>
          </div>
          <Link to={`${base}/calendario?date=${overview.todayKey}&action=new`} className={`${buttonClasses.ghost.md} -ml-3 shrink-0 sm:ml-0`}>
            Planejar uma atividade
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}
    </AdminSurface>
  );
}

function UpcomingEventRow({ item, base, todayKey, highlight }: {
  item: OverviewEvent;
  base: string;
  todayKey: string;
  highlight: boolean;
}) {
  const weekday = item.dayKey === shiftDateKey(todayKey, 1)
    ? 'AMANHÃ'
    : formatWallDate(item.startMs, { weekday: 'short' }).replace('.', '').toUpperCase();
  const dayNumber = formatWallDate(item.startMs, { day: '2-digit' });

  return (
    <li>
      <Link
        to={dashboardEventHref(base, item)}
        className="group -mx-2 flex min-h-16 items-center gap-3.5 rounded-xl px-2 py-3 transition-colors hover:bg-selection/40 focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
      >
        <span
          aria-hidden="true"
          className={`flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl border px-1.5 leading-none tabular-nums ${
            highlight
              ? 'border-accent bg-accent text-accent-ink'
              : 'border-line bg-canvas text-ink'
          }`}
        >
          <span className="text-[10px] font-bold tracking-wide opacity-80">{weekday.slice(0, 3)}</span>
          <span className="mt-0.5 text-base font-bold">{dayNumber}</span>
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block text-[15px] font-semibold leading-snug text-ink [overflow-wrap:anywhere] group-hover:text-primary">
            {item.event.title?.trim() || 'Sem título'}
            {!item.allDay ? <span className="font-normal text-muted"> · {item.startLabel}</span> : null}
          </strong>
          <span className="mt-0.5 block truncate text-sm text-muted">
            {item.event.location?.trim() || 'Local a definir'}
          </span>
        </div>
        <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
      </Link>
    </li>
  );
}
