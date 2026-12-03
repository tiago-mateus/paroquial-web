import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import type { CalendarEvent } from "../../shared/api/events";
import { getTenantEvents } from "../../shared/api/events";
import { usePublicTenant } from "../../shared/hooks/usePublicTenant";
import { EventListSkeleton } from "../events/EventListSkeleton";
import { ErrorState } from "../../shared/components/PageState";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { shiftDateKey } from "../../shared/lib/parishTime";
import { getPublicEventDate, hasEventFinished } from "../events/event.utils";
import { useNow } from "../events/useNow";
import { AgendaDayTimeline } from "./AgendaDayTimeline";
import { AgendaEventDetails } from "./AgendaEventDetails";
import { PublicDatePicker } from "./components/PublicDatePicker";
import {
  endOfMonth,
  getParishToday,
  getPublicEventsForDate,
  formatSelectedDate,
  isSameDay,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from "./calendar.utils";

export function PublicCalendarPage() {
  const { tenantSlug = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const now = useNow();
  const today = getParishToday(now);
  const dateParam = searchParams.get("date");
  const selectedDate = parseDateKey(dateParam) ?? today;
  const selectedKey = toDateKey(selectedDate);
  const todayKey = toDateKey(today);
  const dayHeading = useRef<HTMLHeadingElement>(null);
  const focusSelectedDay = useRef(false);
  const displayedMonth = startOfMonth(selectedDate);
  const monthStart = toDateKey(displayedMonth);
  const monthEnd = toDateKey(endOfMonth(displayedMonth));
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [calendarCursor, setCalendarCursor] = useState<{ selectedKey: string; date: Date } | null>(null);
  const displayedDate = calendarCursor?.selectedKey === selectedKey ? calendarCursor.date : selectedDate;
  const tenantQuery = usePublicTenant(tenantSlug);
  useDocumentTitle("Agenda", tenantQuery.data?.name);

  useEffect(() => {
    if (dateParam !== selectedKey) {
      setSearchParams(current => {
        const next = new URLSearchParams(current);
        next.set("date", selectedKey);
        return next;
      }, { replace: true });
    }
  }, [dateParam, selectedKey, setSearchParams]);

  useEffect(() => {
    if (!focusSelectedDay.current) return;
    focusSelectedDay.current = false;
    dayHeading.current?.focus();
  }, [selectedKey]);

  const eventsQuery = useQuery({
    queryKey: ["events", tenantSlug, monthStart, monthEnd],
    queryFn: ({ signal }) => getTenantEvents(tenantSlug, monthStart, monthEnd, signal),
    enabled: Boolean(tenantSlug),
    placeholderData: (previousData, previousQuery) => previousQuery?.queryKey[1] === tenantSlug ? previousData : undefined,
  });

  const selectedEvents = getPublicEventsForDate(eventsQuery.data ?? [], selectedKey);
  const dayFinished = selectedEvents.length > 0 && selectedEvents.every(event => hasEventFinished(event, now));
  const findNextDay = eventsQuery.isSuccess && !eventsQuery.isPlaceholderData && (dayFinished || selectedEvents.length === 0);
  const dayAfterSelection = shiftDateKey(selectedKey, 1);
  const nextStart = dayAfterSelection < todayKey ? todayKey : dayAfterSelection;
  const nextEnd = shiftDateKey(nextStart, 29);
  const nextEvents = useQuery({
    queryKey: ["events", tenantSlug, nextStart, nextEnd],
    queryFn: ({ signal }) => getTenantEvents(tenantSlug, nextStart, nextEnd, signal),
    enabled: Boolean(tenantSlug) && findNextDay,
    retry: false,
  });
  const nextKey = findNextDay && nextEvents.isSuccess ? nextEvents.data.reduce<string | null>((earliest, event) => {
    const key = getPublicEventDate(event.start);
    return key && key >= nextStart && key <= nextEnd && !hasEventFinished(event, now) && (!earliest || key < earliest) ? key : earliest;
  }, null) : null;
  const nextDate = parseDateKey(nextKey);

  const selectDate = (date: Date) => {
    setCalendarCursor(null);
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      next.set("date", toDateKey(date));
      return next;
    });
  };
  const closeDetails = useCallback(() => setSelectedEvent(null), []);
  const isTodaySelected = isSameDay(selectedDate, today);

  return (
    <main className="min-h-dvh max-w-none bg-canvas p-0 text-ink">
      <h1 className="sr-only">Agenda</h1>
      <div className="mt-5 mx-auto grid max-w-6xl items-start gap-7 px-5 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:px-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-10">
        <section className="min-w-0 max-[374px]:-mx-5 lg:col-start-2 lg:row-start-1" aria-label="Navegação da agenda">
          <PublicDatePicker tenantSlug={tenantSlug} today={today} selectedDate={selectedDate} displayedDate={displayedDate} onSelectDate={selectDate} onNavigateDate={(date) => setCalendarCursor({ selectedKey, date })} />
        </section>

        <section className="grid min-w-0 gap-5 lg:col-start-1 lg:row-start-1" aria-labelledby="selected-date-title">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-5">
            <div>
              <h2 ref={dayHeading} id="selected-date-title" tabIndex={-1} className="m-0 scroll-mt-5 font-display text-2xl font-medium leading-tight text-ink sm:text-3xl">{formatSelectedDate(selectedDate)}</h2>
              <p className="mb-0 mt-1 text-[13px] text-muted">{isTodaySelected ? "Hoje · " : ""}{eventsQuery.isLoading || eventsQuery.isPlaceholderData ? "Carregando eventos…" : eventsQuery.isError ? "Programação indisponível" : dayFinished ? "Programação encerrada" : selectedEvents.length === 0 ? "Nenhum evento" : `${selectedEvents.length} ${selectedEvents.length === 1 ? "evento" : "eventos"}`}</p>
            </div>
            {eventsQuery.isFetching && !eventsQuery.isLoading ? <span role="status" className="text-[13px] text-muted">Atualizando…</span> : null}
            {nextDate ? <button type="button" onClick={() => { focusSelectedDay.current = true; selectDate(nextDate); }} className="min-h-11 rounded-lg px-2 text-left text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">Próxima data com eventos <span className="block text-xs font-medium text-muted">{formatSelectedDate(nextDate)}</span></button> : null}
          </header>
          <div aria-busy={eventsQuery.isFetching && !eventsQuery.isLoading}>
            {eventsQuery.isLoading || eventsQuery.isPlaceholderData ? (
              <EventListSkeleton />
            ) : eventsQuery.isError ? (
              <ErrorState
                title="Não foi possível carregar a agenda"
                description="Verifique sua conexão e tente novamente."
                action={
                  <button type="button" onClick={() => eventsQuery.refetch()} className="min-h-11 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-hover">
                    Tentar novamente
                  </button>
                }
              />
            ) : (
              <AgendaDayTimeline events={selectedEvents} now={now} dayFinished={dayFinished} onSelect={setSelectedEvent} />
            )}
          </div>
        </section>
      </div>

      <AgendaEventDetails event={selectedEvent} onClose={closeDetails} locationContext={[tenantQuery.data?.name, tenantQuery.data?.cidade, tenantQuery.data?.estado].filter(Boolean).join(", ")} />
    </main>
  );
}
