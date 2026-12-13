import { CalendarX2 } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { EmptyState } from "../../shared/components/PageState";
import { getEventDisplayState, getNextPublicEventStart } from "../events/event.utils";
import { EventListItem } from "../events/EventListItem";
import { EventList } from "../events/EventList";

export function AgendaDayTimeline({ events, now, dayFinished, onSelect }: { events: CalendarEvent[]; now: Date; dayFinished: boolean; onSelect: (event: CalendarEvent) => void }) {
  if (!events.length) {
    return (
      <EmptyState
        icon={<CalendarX2 size={20} />}
        title="Sem eventos neste dia"
        compact
        variant="inline"
      />
    );
  }

  const nextStart = getNextPublicEventStart(events, now);

  return (
    <EventList label="Eventos do dia">
      {events.map(event => (
        <li key={event.occurrenceId}>
          <EventListItem layout="agenda" event={event} state={getEventDisplayState(event, now, nextStart)} hideFinishedStatus={dayFinished} onSelect={() => onSelect(event)} />
        </li>
      ))}
    </EventList>
  );
}
