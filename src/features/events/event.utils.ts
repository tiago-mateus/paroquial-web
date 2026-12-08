import type { CalendarEvent, EventType } from "../../shared/api/events";
import { parseWallClock, wallClockNow, wallDateKey, wallTimeLabel } from "../../shared/lib/parishTime";

export type EventDisplayState = "scheduled" | "next" | "happening" | "finished";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export function isPublicAllDayEvent(event: CalendarEvent) {
  const start = parseWallClock(event.start);
  const end = parseWallClock(event.end);
  // The calendar stores full days from midnight through 23:59 or later.
  return start !== null && end !== null && start % DAY === 0 && end - start >= DAY - MINUTE;
}

export const publicEventTypeLabels: Record<EventType, string> = {
  missa: "Missa", novena: "Novena", reuniao: "Reunião", encontro: "Encontro",
  adoracao: "Adoração", movimento: "Movimento", outro: "Outro evento",
};

export function getNextPublicEventStart(events: CalendarEvent[], now: Date) {
  const current = wallClockNow(now);
  return events.reduce((earliest, event) => {
    if (isPublicAllDayEvent(event)) return earliest;
    const start = parseWallClock(event.start);
    return start !== null && start > current ? Math.min(earliest, start) : earliest;
  }, Infinity);
}

export function getEventDisplayState(event: CalendarEvent, now: Date, nextStart?: number): EventDisplayState {
  if (isEventHappeningNow(event, now)) return "happening";
  if (hasEventFinished(event, now)) return "finished";
  return !isPublicAllDayEvent(event) && parseWallClock(event.start) === nextStart ? "next" : "scheduled";
}

export function hasEventFinished(event: CalendarEvent, now: Date) {
  const start = parseWallClock(event.start);
  const end = parseWallClock(event.end);
  const current = wallClockNow(now);
  if (start === null) return true;
  return end !== null && end > start ? end <= current : start < current;
}

export function isEventHappeningNow(event: CalendarEvent, now: Date) {
  const start = parseWallClock(event.start);
  const end = parseWallClock(event.end);
  const current = wallClockNow(now);
  return start !== null && end !== null && start <= current && current < end && !isPublicAllDayEvent(event);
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
  if (isPublicAllDayEvent(event)) return "Dia inteiro";
  const start = parseWallClock(event.start);
  const end = parseWallClock(event.end);
  if (start === null) return "Horário a confirmar";
  const time = wallTimeLabel(start);
  return end !== null && end > start ? `${time}${separator}${wallTimeLabel(end)}` : time;
}

export function formatEventTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
