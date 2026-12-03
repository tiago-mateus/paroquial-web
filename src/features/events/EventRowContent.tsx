import { ChevronRight } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { formatPublicEventTime, type EventDisplayState } from "./event.utils";

type Props = { event: CalendarEvent; state: EventDisplayState; hideFinishedStatus?: boolean };

/** Shared content; callers keep the correct link or button interaction. */
export function EventRowContent({ event, state, hideFinishedStatus = false }: Props) {
  const finished = state === "finished";
  const highlighted = state === "next" || state === "happening";
  const status = state === "happening" ? "Acontecendo agora" : state === "next" ? "Próximo horário" : finished && !hideFinishedStatus ? "Encerrado" : null;
  const time = formatPublicEventTime(event.start);
  return <>
    <time dateTime={event.start} className={`min-w-[5ch] text-base font-extrabold leading-6 tabular-nums ${highlighted ? "text-primary" : finished ? "text-muted" : "text-ink"}`}>{time}</time>
    <span className="min-w-0">
      <strong className="block text-base font-bold leading-6 text-ink [overflow-wrap:anywhere]">{event.title}</strong>
      <span className="block text-sm leading-5 text-muted [overflow-wrap:anywhere]">{event.location?.trim() || "Local a confirmar"}</span>
      {status ? <span className={`block text-xs font-semibold leading-5 ${finished ? "text-muted" : "text-primary"}`}>{status}</span> : null}
    </span>
    <ChevronRight size={16} aria-hidden="true" className="self-center text-muted" />
  </>;
}
