import { Link } from "react-router-dom";
import type { CalendarEvent } from "../../shared/api/events";
import type { EventDisplayState } from "./event.utils";
import { EventRowContent } from "./EventRowContent";

type Props = { event: CalendarEvent; state: EventDisplayState; hideFinishedStatus?: boolean } & (
  { href: string; onSelect?: never } | { href?: never; onSelect: () => void }
);

/** One visual contract, preserving native link and button semantics. */
export function EventListItem({ event, state, href, onSelect, hideFinishedStatus = false }: Props) {
  const highlighted = state === "next" || state === "happening";
  const className = `grid min-h-16 w-full grid-cols-[minmax(0,1fr)_1rem] items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left transition-colors hover:bg-selection/75 active:bg-selection focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${highlighted ? "bg-selection" : "bg-surface"}`;
  const content = <EventRowContent event={event} state={state} hideFinishedStatus={hideFinishedStatus} />;
  return href !== undefined
    ? <Link to={href} className={className}>{content}</Link>
    : <button type="button" onClick={onSelect} className={className}>{content}</button>;
}
