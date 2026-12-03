import { CalendarX2 } from "lucide-react";
import type { CalendarEvent } from "../../shared/api/events";
import { EmptyState } from "../../shared/components/PageState";
import { parseWallClock, wallClockNow } from "../../shared/lib/parishTime";
import { getEventDisplayState } from "../events/event.utils";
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

  const current = wallClockNow(now);
  const starts = events.map(event => parseWallClock(event.start));
  const nextStart = starts.reduce<number>((earliest, start) => start !== null && start > current ? Math.min(earliest, start) : earliest, Infinity);

  return (
    <EventList label="Eventos do dia">
      {events.map((event, index) => (
        <li key={event.occurrenceId}>
          <EventListItem event={event} state={getEventDisplayState(event, now, starts[index] === nextStart ? event.occurrenceId : undefined)} hideFinishedStatus={dayFinished} onSelect={() => onSelect(event)} />
        </li>
      ))}
    </EventList>
  );
}
