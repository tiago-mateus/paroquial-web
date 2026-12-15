import { ChevronRight } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { formatEventTimeRange, publicEventTypeLabels, type EventDisplayState } from "./event.utils";

type Props = { event: CalendarEvent; state: EventDisplayState; hideFinishedStatus?: boolean };

function eventStatusLabel(state: EventDisplayState, hideFinishedStatus: boolean) {
  if (state === "happening") return "Em andamento";
  if (state === "next") return "A seguir";
  return state === "finished" && !hideFinishedStatus ? "Encerrado" : null;
}

export function EventRowContent({ event, state, hideFinishedStatus = false }: Props) {
  const status = eventStatusLabel(state, hideFinishedStatus);
  const highlighted = state === "next" || state === "happening";
  const timing = formatEventTimeRange(event, "|");
  const [start, end] = timing.split("|");
  const hasStartTime = start !== "Dia inteiro" && start !== "Horário a confirmar";
  const category = publicEventTypeLabels[event.type];
  const showCategory = event.type !== "outro" && category && !comparableLabel(event.title).includes(comparableLabel(category));
  return <>
    <strong className="col-start-2 row-start-1 min-w-0 self-start text-base font-bold leading-6 text-ink [overflow-wrap:anywhere]">{event.title}</strong>
    <span className="col-start-1 row-start-1 row-span-2 flex min-w-0 flex-col self-start gap-0.5 [overflow-wrap:anywhere]">
      {hasStartTime ? (
        <time dateTime={event.start} className={`text-base font-extrabold leading-6 tabular-nums ${highlighted ? "text-primary" : "text-ink"}`}>{start}</time>
      ) : (
        <span className="text-xs font-semibold leading-4 text-muted">{start}</span>
      )}
      {end && event.end ? <time dateTime={event.end} className="text-xs leading-4 text-muted tabular-nums">até {end}</time> : null}
      {status && <span className={`text-xs font-semibold leading-4 ${highlighted ? "text-primary" : "text-muted"}`}>{status}</span>}
    </span>
    <span className="col-start-2 row-start-2 grid min-w-0 gap-y-0.5 self-start">
      <span className="min-w-0 text-sm leading-5 text-muted [overflow-wrap:anywhere]">{event.location?.trim() || "Local a confirmar"}</span>
      {showCategory && <span className="text-xs leading-4 text-muted">{category}</span>}
    </span>
    <ChevronRight size={16} aria-hidden="true" className="col-start-3 row-start-1 row-span-2 self-center text-muted" />
  </>;
}

function comparableLabel(value: string) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "");
}
