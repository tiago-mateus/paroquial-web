import { ChevronRight, MapPin } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { formatPublicEventTime, isPublicAllDayEvent, type EventDisplayState } from "./event.utils";

type Props = { event: CalendarEvent; state: EventDisplayState; hideFinishedStatus?: boolean };

/** Shared content; callers keep the correct link or button interaction. */
export function EventRowContent({ event, state, hideFinishedStatus = false }: Props) {
  const finished = state === "finished";
  const highlighted = state === "next" || state === "happening";
  const status = state === "happening" ? "Em andamento" : state === "next" ? "A seguir" : finished && !hideFinishedStatus ? "Encerrado" : null;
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
