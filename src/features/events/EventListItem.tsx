import { Link } from "react-router-dom";
import type { CalendarEvent } from "../../shared/api/events";
import type { EventDisplayState } from "./event.utils";
import { EventRowContent } from "./EventRowContent";

type Props = { event: CalendarEvent; state: EventDisplayState; hideFinishedStatus?: boolean } & (
  { href: string; onSelect?: never } | { href?: never; onSelect: () => void }
);

/** One visual contract, preserving native link and button semantics. */
export function EventListItem({ event, state, href, onSelect, hideFinishedStatus = false }: Props) {
  const className = `grid min-h-16 w-full grid-cols-[5ch_minmax(0,1fr)_1rem] items-start gap-2 rounded-lg px-1 py-2 text-left transition-colors hover:bg-selection/35 active:bg-selection/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none sm:gap-4 sm:px-2 ${state === "next" ? "bg-selection" : ""}`;
  const content = <EventRowContent event={event} state={state} hideFinishedStatus={hideFinishedStatus} />;
  return href !== undefined
    ? <Link to={href} className={className}>{content}</Link>
    : <button type="button" onClick={onSelect} className={className}>{content}</button>;
}
