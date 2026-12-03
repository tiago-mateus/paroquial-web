import type { CalendarEvent, EventType } from "../../shared/api/events";
import { parseWallClock, wallClockNow, wallDateKey, wallTimeLabel } from "../../shared/lib/parishTime";

export type EventDisplayState = "scheduled" | "next" | "happening" | "finished";

export const publicEventTypeLabels: Record<EventType, string> = {
  missa: "Missa", novena: "Novena", reuniao: "Reunião", encontro: "Encontro",
  adoracao: "Adoração", movimento: "Movimento", outro: "Outro evento",
};

export function getNextPublicEventStart(events: CalendarEvent[], now: Date) {
  const current = wallClockNow(now);
  return events.reduce((earliest, event) => {
    const start = parseWallClock(event.start);
    return start !== null && start > current ? Math.min(earliest, start) : earliest;
  }, Infinity);
}

export function getEventDisplayState(event: CalendarEvent, now: Date, nextStart?: number): EventDisplayState {
  if (isEventHappeningNow(event, now)) return "happening";
  if (hasEventFinished(event, now)) return "finished";
  return parseWallClock(event.start) === nextStart ? "next" : "scheduled";
}

export function hasEventFinished(event: CalendarEvent, now: Date) {
  const cutoff = parseWallClock(event.end) ?? parseWallClock(event.start);
  return cutoff === null || cutoff < wallClockNow(now);
}

export function isEventHappeningNow(event: CalendarEvent, now: Date) {
  const start = parseWallClock(event.start);
  const end = parseWallClock(event.end);
  const current = wallClockNow(now);
  return start !== null && end !== null && start <= current && end >= current;
}

export function getPublicEventDate(value: string) {
  const time = parseWallClock(value);
  return time === null ? null : wallDateKey(time);
}

export function formatPublicEventTime(value: string) {
  const time = parseWallClock(value);
  return time === null ? "--:--" : wallTimeLabel(time);
}

export function formatEventTimeRange(event: CalendarEvent, separator = " - ") {
  return event.end
    ? `${formatPublicEventTime(event.start)}${separator}${formatPublicEventTime(event.end)}`
    : formatPublicEventTime(event.start);
}

export function formatEventTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
