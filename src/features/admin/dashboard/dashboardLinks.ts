import type { OverviewEvent } from './agendaOverview';

/** One occurrence, including recurring series, opens the existing calendar editor. */
export function dashboardEventHref(base: string, item: OverviewEvent) {
  const params = new URLSearchParams({ date: item.dayKey, event: item.event.occurrenceId });
  return `${base}/calendario?${params}`;
}
