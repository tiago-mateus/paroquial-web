import { CalendarX2 } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { EmptyState } from "../../shared/components/PageState";
import { getEventDisplayState, hasEventFinished } from "../events/event.utils";
import { EventListItem } from "../events/EventListItem";
import { EventList } from "../events/EventList";

export function AgendaDayTimeline({ events, now, dayFinished, onSelect }: { events: CalendarEvent[]; now: Date; dayFinished: boolean; onSelect: (event: CalendarEvent) => void }) {
  if (!events.length) {
    return (
      <EmptyState
        icon={<CalendarX2 size={20} />}
        title="Sem eventos neste dia"
        description="Nenhuma missa, encontro ou celebração cadastrada para esta data."
        variant="inline"
      />
    );
  }

  const highlightedOccurrenceId = events.find((event) => !hasEventFinished(event, now))?.occurrenceId;

  return (
    <EventList>
      {events.map((event) => (
        <li key={event.occurrenceId}>
          <EventListItem event={event} state={getEventDisplayState(event, now, highlightedOccurrenceId)} hideFinishedStatus={dayFinished} onSelect={() => onSelect(event)} />
        </li>
      ))}
    </EventList>
  );
}
