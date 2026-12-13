import { ChevronRight, MapPin } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { formatEventTimeRange, formatPublicEventTime, isPublicAllDayEvent, publicEventTypeLabels, type EventDisplayState } from "./event.utils";

type Props = { event: CalendarEvent; state: EventDisplayState; hideFinishedStatus?: boolean };

/** Shared content; callers keep the correct link or button interaction. */
export function EventRowContent({ event, state, hideFinishedStatus = false }: Props) {
  const finished = state === "finished";
  const highlighted = state === "next" || state === "happening";
  const status = eventStatusLabel(state, hideFinishedStatus);
  const time = formatPublicEventTime(event.start);
  const allDay = isPublicAllDayEvent(event);
  const timeColor = highlighted ? "text-primary" : finished ? "text-muted" : "text-ink";
  return <>
    <span className="grid min-w-0 gap-1">
      <strong className="block text-base font-bold leading-6 text-ink [overflow-wrap:anywhere]">{event.title}</strong>
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm leading-5">
        {allDay || time === "--:--" ? (
          <span className={`font-bold ${timeColor}`}>{allDay ? "Dia inteiro" : "Horário a confirmar"}</span>
        ) : (
          <time dateTime={event.start} className={`font-bold tabular-nums ${timeColor}`}>{time}</time>
        )}
        {status ? (
          <span className={`inline-flex items-center gap-2 text-xs font-semibold ${finished ? "text-muted" : "text-primary"}`}>
            <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-current" />
            {status}
          </span>
        ) : null}
      </span>
      <span className="flex min-w-0 items-start gap-1.5 text-sm leading-5 text-muted">
        <MapPin size={14} aria-hidden="true" className="mt-[3px] shrink-0" />
        <span className="min-w-0 [overflow-wrap:anywhere]">{event.location?.trim() || "Local a confirmar"}</span>
      </span>
    </span>
    <ChevronRight size={16} aria-hidden="true" className="text-muted" />
  </>;
}

function eventStatusLabel(state: EventDisplayState, hideFinishedStatus: boolean) {
  if (state === "happening") return "Em andamento";
  if (state === "next") return "A seguir";
  return state === "finished" && !hideFinishedStatus ? "Encerrado" : null;
}

export function AgendaEventRowContent({ event, state, hideFinishedStatus = false }: Props) {
  const status = eventStatusLabel(state, hideFinishedStatus);
  const highlighted = state === "next" || state === "happening";
  const timing = formatEventTimeRange(event, "|");
  const [start, end] = timing.split("|");
  const hasStartTime = start !== "Dia inteiro" && start !== "Horário a confirmar";
  const category = publicEventTypeLabels[event.type];
  const showCategory = event.type !== "outro" && category && !comparableLabel(event.title).includes(comparableLabel(category));
  return <>
    <strong className="col-start-2 row-start-1 min-w-0 self-end text-base font-bold leading-5 text-ink [overflow-wrap:anywhere]">{event.title}</strong>
    <span className="col-start-1 row-start-1 row-span-2 flex min-w-0 flex-col self-stretch justify-center border-r border-line pr-1.5">
      {hasStartTime ? (
        <time dateTime={event.start} className={`text-base font-bold leading-5 tabular-nums ${highlighted ? "text-primary" : "text-ink"}`}>{start}</time>
      ) : (
        <span className="text-xs font-semibold leading-4 text-muted">{start}</span>
      )}
      {end && event.end ? <time dateTime={event.end} className="text-xs leading-4 text-muted tabular-nums">até {end}</time> : null}
    </span>
    <span className="col-start-2 row-start-2 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 self-start">
      <span className="min-w-0 text-sm leading-5 text-muted [overflow-wrap:anywhere]">{event.location?.trim() || "Local a confirmar"}</span>
      {status || showCategory ? (
        <span className="flex flex-wrap gap-x-2 text-xs leading-4">
          {status ? <span className={`font-semibold ${highlighted ? "text-primary" : "text-muted"}`}>{status}</span> : null}
          {showCategory ? <span className="text-muted">{category}</span> : null}
        </span>
      ) : null}
    </span>
    <ChevronRight size={16} aria-hidden="true" className="col-start-3 row-start-1 row-span-2 self-center text-muted" />
  </>;
}

function comparableLabel(value: string) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "");
}
