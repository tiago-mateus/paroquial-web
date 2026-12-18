import type { CalendarEvent } from "../../shared/api/events";
import type { EventDisplayState } from "./event.utils";
import { eventRowGeometry } from "./eventListStyles";
import { EventRowContent } from "./EventRowContent";

type Props = {
  event: CalendarEvent;
  state: EventDisplayState;
  hideFinishedStatus?: boolean;
  hideEndTime?: boolean;
  onSelect: () => void;
};

export function EventListItem({
  event,
  state,
  onSelect,
  hideFinishedStatus = false,
  hideEndTime = false,
}: Props) {
  const className = `${eventRowGeometry} w-full bg-surface text-left transition-colors hover:bg-selection/75 active:bg-selection focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none`;
  return (
    <button type="button" onClick={onSelect} aria-haspopup="dialog" className={className}>
      <EventRowContent
        event={event}
        state={state}
        hideFinishedStatus={hideFinishedStatus}
        hideEndTime={hideEndTime}
      />
    </button>
  );
}
