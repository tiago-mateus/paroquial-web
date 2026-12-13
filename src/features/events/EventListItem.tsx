import { Link } from "react-router-dom";
import type { CalendarEvent } from "../../shared/api/events";
import type { EventDisplayState } from "./event.utils";
import { agendaEventRowGeometry } from "./eventListStyles";
import { AgendaEventRowContent, EventRowContent } from "./EventRowContent";

type Props = { event: CalendarEvent; state: EventDisplayState; hideFinishedStatus?: boolean; layout?: "stacked" | "agenda" } & (
  { href: string; onSelect?: never } | { href?: never; onSelect: () => void }
);

/** Shared interactions for both list layouts. */
export function EventListItem({ event, state, href, onSelect, hideFinishedStatus = false, layout = "stacked" }: Props) {
  const highlighted = state === "next" || state === "happening";
  const geometry = layout === "agenda" ? agendaEventRowGeometry : "grid min-h-16 grid-cols-[minmax(0,1fr)_1rem] items-center gap-3 rounded-xl px-3 py-2.5";
  const className = `${geometry} w-full border border-line text-left transition-colors hover:bg-selection/75 active:bg-selection focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${highlighted ? "bg-selection" : "bg-surface"}`;
  const Content = layout === "agenda" ? AgendaEventRowContent : EventRowContent;
  const content = <Content event={event} state={state} hideFinishedStatus={hideFinishedStatus} />;
  return href !== undefined
    ? <Link to={href} className={className}>{content}</Link>
    : <button type="button" onClick={onSelect} className={className}>{content}</button>;
}
