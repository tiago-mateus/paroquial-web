import { ChevronRight } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { formatEventTimeRange, type EventDisplayState } from "./event.utils";

type Props = {
  event: CalendarEvent;
  state: EventDisplayState;
  hideFinishedStatus?: boolean;
  hideEndTime?: boolean;
};

function eventStatusLabel(state: EventDisplayState, hideFinishedStatus: boolean) {
  if (state === "happening") return "Em andamento";
  if (state === "next") return "A seguir";
  return state === "finished" && !hideFinishedStatus ? "Encerrado" : null;
}

export function EventRowContent({
  event,
  state,
  hideFinishedStatus = false,
  hideEndTime = false,
}: Props) {
  const status = eventStatusLabel(state, hideFinishedStatus);
  const highlighted = state === "next" || state === "happening";
  const timing = formatEventTimeRange(event, "|");
  const [start, end] = timing.split("|");
  const hasStartTime = start !== "Dia inteiro" && start !== "Horário a confirmar";
  return (
    <span className="flex w-full min-w-0 items-center gap-3 sm:gap-4">
      <span className="flex min-w-0 flex-1 flex-row-reverse items-start justify-end gap-3 sm:gap-4">
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <strong className="min-w-0 text-[15px] font-bold leading-5 text-ink [overflow-wrap:anywhere]">
              {event.title}
            </strong>
            {status ? (
              <span
                className={
                  "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold leading-4 " +
                  (highlighted ? "bg-selection text-primary" : "bg-canvas text-muted")
                }
              >
                {status}
              </span>
            ) : null}
          </span>
          <span className="min-w-0 text-[13px] leading-5 text-muted [overflow-wrap:anywhere]">
            {event.location?.trim() || "Local a confirmar"}
          </span>
        </span>

        <span className="flex w-[4.25rem] shrink-0 flex-col items-start sm:w-[4.75rem]">
          <span className="flex w-14 max-w-full flex-col items-center gap-1 text-center">
            {hasStartTime ? (
              <time
                dateTime={event.start}
                className={`text-[15px] font-extrabold leading-5 tabular-nums ${highlighted ? "text-primary" : "text-ink"}`}
              >
                {start}
              </time>
            ) : (
              <span className="text-xs font-semibold leading-5 text-muted">{start}</span>
            )}
            {!hideEndTime && end && event.end ? (
              <time dateTime={event.end} className="text-xs leading-4 text-muted tabular-nums">
                até {end}
              </time>
            ) : null}
          </span>
        </span>
      </span>

      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
    </span>
  );
}
