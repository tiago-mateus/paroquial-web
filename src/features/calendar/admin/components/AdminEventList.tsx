import { CalendarX2, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { useId } from 'react';
import type { CalendarEvent } from '../../../../shared/api/events';
import { EmptyState } from '../../../../shared/components/PageState';
import { parseWallClock, wallDateKey } from '../../../../shared/lib/parishTime';
import { buttonClasses } from '../../../../shared/styles/controls';
import { AdminActionMenu } from '../../../admin/AdminActionMenu';
import { EventList } from '../../../events/EventList';
import { eventRowGeometry } from '../../../events/eventListStyles';
import {
  formatEventTimeRange,
  getEventDisplayState,
  getNextPublicEventStart,
  isPublicAllDayEvent,
  type EventDisplayState,
} from '../../../events/event.utils';
import { getEventTitle } from '../eventPresentation';

export type AdminEventListActions = {
  onEdit: (event: CalendarEvent) => void;
  onDuplicate: (event: CalendarEvent) => void;
  onDelete: (event: CalendarEvent) => void;
};

type AdminEventListProps = AdminEventListActions & {
  events: CalendarEvent[];
  now?: Date;
  dayFinished?: boolean;
  isFiltered?: boolean;
  emptyScope?: 'day' | 'week' | 'month';
  onCreate: () => void;
  onClearFilters: () => void;
};

const emptyTitles = {
  day: 'Sem eventos neste dia',
  week: 'Sem eventos nesta semana',
  month: 'Sem eventos neste mês',
} as const;

function eventStatusLabel(state: EventDisplayState, hideFinishedStatus: boolean) {
  if (state === 'happening') return 'Em andamento';
  if (state === 'next') return 'A seguir';
  return state === 'finished' && !hideFinishedStatus ? 'Encerrado' : null;
}

export function AdminEventList({
  events,
  now,
  dayFinished = false,
  isFiltered = false,
  emptyScope = 'day',
  onEdit,
  onDuplicate,
  onDelete,
  onCreate,
  onClearFilters,
}: AdminEventListProps) {
  if (!events.length) {
    if (isFiltered) {
      return (
        <EmptyState
          variant="inline"
          title="Nenhum evento com estes filtros"
          action={
            <button type="button" onClick={onClearFilters} className={buttonClasses.ghost.md}>
              Limpar filtros
            </button>
          }
        />
      );
    }

    return (
      <EmptyState
        icon={<CalendarX2 size={20} />}
        title={emptyTitles[emptyScope]}
        compact
        variant="inline"
        action={
          <button type="button" onClick={onCreate} className={buttonClasses.ghost.md}>
            <Plus size={16} aria-hidden="true" />
            Adicionar evento neste dia
          </button>
        }
      />
    );
  }

  const currentNow = now ?? new Date();
  const nextStart = getNextPublicEventStart(events, currentNow);

  return (
    <EventList label="Eventos da data selecionada">
      {events.map((event, index) => (
        <li key={`${event.occurrenceId}-${event.start}-${index}`}>
          <EventRow
            event={event}
            state={getEventDisplayState(event, currentNow, nextStart)}
            hideFinishedStatus={dayFinished}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
          />
        </li>
      ))}
    </EventList>
  );
}

function EventRow({
  event,
  state,
  hideFinishedStatus,
  onEdit,
  onDuplicate,
  onDelete,
}: AdminEventListActions & {
  event: CalendarEvent;
  state: EventDisplayState;
  hideFinishedStatus: boolean;
}) {
  const titleId = useId();
  const title = getEventTitle(event);
  const status = eventStatusLabel(state, hideFinishedStatus);
  const highlighted = state === 'next' || state === 'happening';
  const timing = formatEventTimeRange(event, '|');
  const [start, end] = timing.split('|');
  const hasStartTime = start !== 'Dia inteiro' && start !== 'Horário a confirmar';
  const location = event.location?.trim();

  const startClock = parseWallClock(event.start);
  const endClock = parseWallClock(event.end);
  const endDateKey =
    startClock !== null &&
    endClock !== null &&
    endClock > startClock &&
    !isPublicAllDayEvent(event) &&
    wallDateKey(startClock) !== wallDateKey(endClock)
      ? wallDateKey(endClock)
      : null;
  const overnightDate = endDateKey ? `${endDateKey.slice(8, 10)}/${endDateKey.slice(5, 7)}` : null;

  return (
    <article
      aria-labelledby={titleId}
      className={`${eventRowGeometry} group relative w-full bg-surface transition-colors hover:bg-selection/75 has-[:focus-visible]:bg-selection/55 motion-reduce:transition-none`}
    >
      <div className="flex min-w-0 flex-1 flex-row-reverse items-start justify-end gap-3 sm:gap-4">
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h3 id={titleId} className="m-0 min-w-0 text-[15px] font-bold leading-5 text-ink">
              <button
                type="button"
                onClick={() => onEdit(event)}
                aria-label={`Editar ${title}`}
                className={`min-w-0 text-left font-bold text-ink [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus focus-visible:after:[outline-style:solid] ${event.title?.trim() ? '' : 'italic'}`}
              >
                {title}
              </button>
            </h3>
            {status ? (
              <span
                className={
                  'inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold leading-4 ' +
                  (highlighted ? 'bg-selection text-primary' : 'bg-canvas text-muted')
                }
              >
                {status}
              </span>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] leading-5">
            {location ? (
              <span className="min-w-0 text-muted [overflow-wrap:anywhere]">{location}</span>
            ) : (
              <span className="font-medium text-warning">Local a definir</span>
            )}
            {event.repeat !== 'none' ? (
              <>
                <span aria-hidden="true" className="text-muted/60">·</span>
                <span className="text-muted">{event.repeat === 'weekly' ? 'Semanal' : 'Mensal'}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex w-[4.25rem] shrink-0 flex-col items-start sm:w-[4.75rem]">
          <div className="flex w-14 max-w-full flex-col items-center gap-1 text-center">
            {hasStartTime ? (
              <time
                dateTime={event.start}
                className={`text-[15px] font-extrabold leading-5 tabular-nums ${highlighted ? 'text-primary' : 'text-ink'}`}
              >
                {start}
              </time>
            ) : (
              <span className="text-xs font-semibold leading-5 text-muted">{start}</span>
            )}
            {end && event.end ? (
              <time dateTime={event.end} className="text-xs leading-4 text-muted tabular-nums">
                até {end}
              </time>
            ) : null}
            {overnightDate ? (
              <span className="text-[11px] leading-4 text-muted tabular-nums">{overnightDate}</span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="relative z-10 -my-1.5 -mr-1.5 shrink-0 [&>button]:min-h-11 [&>button]:min-w-11 [&>button]:rounded-xl [&>button]:text-muted [&>button:hover]:bg-selection [&>button:hover]:text-ink">
        <AdminActionMenu
          quiet
          label={title}
          actions={[
            { label: `Editar ${title}`, icon: Pencil, onClick: () => onEdit(event) },
            { label: `Duplicar ${title}`, icon: Copy, onClick: () => onDuplicate(event) },
            {
              label: event.repeat === 'none' ? `Excluir ${title}` : `Excluir série: ${title}`,
              icon: Trash2,
              danger: true,
              onClick: () => onDelete(event),
            },
          ]}
        />
      </div>
    </article>
  );
}
