import { CalendarClock } from "lucide-react";
import { Link } from "react-router-dom";
import type { CalendarEvent } from "../../shared/api/events";
import { EmptyState } from "../../shared/components/PageState";
import { getEventDisplayState, getNextPublicEventStart, hasEventFinished } from "../events/event.utils";
import { formatWallDate, parseWallClock } from "../../shared/lib/parishTime";
import { EventListItem } from "../events/EventListItem";
import { EventList } from "../events/EventList";
import { useNow } from "../events/useNow";

const MAX_HOME_EVENTS = 3;

export function TodayEventsList({ events, nextEvent, agendaHref, onSelect }: { events: CalendarEvent[]; nextEvent?: CalendarEvent; agendaHref: string; onSelect: (event: CalendarEvent) => void }) {
  const now = useNow();

  if (!events.length) {
    if (nextEvent) return <NextEventPreview event={nextEvent} onSelect={onSelect} />;
    return (
      <EmptyState
        icon={<CalendarClock size={20} />}
        title="Nada agendado para hoje"
        variant="inline"
        description="Nenhuma missa, encontro ou celebração cadastrada para esta data."
      />
    );
  }

  const nextStart = getNextPublicEventStart(events, now);
  const firstActiveIndex = events.findIndex((event) => !hasEventFinished(event, now));
  const startIndex = firstActiveIndex < 0
    ? Math.max(0, events.length - MAX_HOME_EVENTS)
    : Math.min(firstActiveIndex, Math.max(0, events.length - MAX_HOME_EVENTS));
  const visibleEvents = events.slice(startIndex, startIndex + MAX_HOME_EVENTS);
  const hiddenCount = events.length - visibleEvents.length;

  return (
    <div>
      <EventList label="Eventos de hoje">
        {visibleEvents.map((event) => (
          <li key={`${event.occurrenceId}-${event.start}`}>
            <EventListItem
              event={event}
              state={getEventDisplayState(event, now, nextStart)}
              hideFinishedStatus={firstActiveIndex < 0}
              hideEndTime
              onSelect={() => onSelect(event)}
            />
          </li>
        ))}
      </EventList>
      {hiddenCount > 0 ? (
        <Link
          to={agendaHref}
          className="mt-2 flex min-h-12 items-center justify-center border-t border-line/70 px-4 text-sm font-semibold text-primary transition-colors hover:bg-selection/35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        >
          Ver mais {hiddenCount} {hiddenCount === 1 ? "evento" : "eventos"}
        </Link>
      ) : null}
    </div>
  );
}

function NextEventPreview({ event, onSelect }: { event: CalendarEvent; onSelect: (event: CalendarEvent) => void }) {
  const eventTime = parseWallClock(event.start);
  return (
    <div className="grid gap-2">
      <p className="m-0 text-sm font-medium text-muted">Próximo na agenda{eventTime === null ? "" : ` · ${formatWallDate(eventTime, { weekday: "short", day: "2-digit", month: "short" }).replace(/\./g, "")}`}</p>
      <EventList>
        <li><EventListItem event={event} state="next" onSelect={() => onSelect(event)} /></li>
      </EventList>
    </div>
  );
}
