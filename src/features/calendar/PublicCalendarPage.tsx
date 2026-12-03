import { useQuery } from "@tanstack/react-query";
import { ChevronRight, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import type { CalendarEvent } from "../../shared/api/events";
import { getTenantEvents } from "../../shared/api/events";
import { usePublicTenant } from "../../shared/hooks/usePublicTenant";
import { EventListSkeleton } from "../events/EventListSkeleton";
import { EmptyState, ErrorState } from "../../shared/components/PageState";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { shiftDateKey } from "../../shared/lib/parishTime";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import { getPublicEventDate, hasEventFinished, publicEventTypeLabels } from "../events/event.utils";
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
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const focusSelectedDay = useRef(false);
  const displayedMonth = startOfMonth(selectedDate);
  const monthStart = toDateKey(displayedMonth);
  const monthEnd = toDateKey(endOfMonth(displayedMonth));
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({ date: "", type: "", location: "" });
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
  const types = [...new Set(selectedEvents.map(event => event.type))].filter(type => Object.hasOwn(publicEventTypeLabels, type));
  const locations = [...new Set(selectedEvents.map(event => event.location?.trim() ?? "").filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const selectedType = filters.date === selectedKey ? types.find(type => type === filters.type) ?? "" : "";
  const selectedLocation = filters.date === selectedKey && locations.includes(filters.location) ? filters.location : "";
  const filtered = Boolean(selectedType || selectedLocation);
  const visibleEvents = filtered ? selectedEvents.filter(event =>
    (!selectedType || event.type === selectedType) && (!selectedLocation || event.location?.trim() === selectedLocation)
  ) : selectedEvents;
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
  const loadingDay = eventsQuery.isLoading || eventsQuery.isPlaceholderData;
  const daySummary = loadingDay ? "Carregando eventos…"
    : eventsQuery.isError ? "Programação indisponível"
    : filtered ? `${visibleEvents.length} de ${selectedEvents.length} eventos`
    : dayFinished ? "Programação encerrada"
    : selectedEvents.length === 0 ? "Nenhum evento"
    : `${selectedEvents.length} ${selectedEvents.length === 1 ? "evento" : "eventos"}`;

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
      <div className="mx-auto grid max-w-6xl items-start gap-4 px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <section className="min-w-0 lg:col-start-2 lg:row-start-1" aria-label="Navegação da agenda">
          <PublicDatePicker tenantSlug={tenantSlug} today={today} selectedDate={selectedDate} displayedDate={displayedDate} onSelectDate={selectDate} onNavigateDate={(date) => setCalendarCursor({ selectedKey, date })} />
        </section>

        <section className="grid min-w-0 gap-2 lg:col-start-1 lg:row-start-1" aria-labelledby="selected-date-title">
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b border-line pb-1 sm:pb-2">
            <h2 ref={dayHeading} id="selected-date-title" tabIndex={-1} className="col-span-2 m-0 scroll-mt-5 font-display text-[1.375rem] font-medium leading-tight text-ink [overflow-wrap:anywhere] sm:col-span-1 sm:text-3xl">{formatSelectedDate(selectedDate)}</h2>
            <p className="col-start-1 row-start-2 m-0 grid min-h-11 content-center text-sm text-muted sm:min-h-6" aria-live="polite">{(isTodaySelected ? "Hoje · " : "") + daySummary}</p>
            {eventsQuery.isSuccess && !eventsQuery.isPlaceholderData && (types.length > 1 || locations.length > 1) ? (
              <button ref={filterTrigger} type="button" aria-expanded={filtersOpen} aria-controls="agenda-filters" onClick={() => setFiltersOpen(open => !open)} className={`${buttonClasses.ghost.md} col-start-2 row-start-2 justify-self-end px-2.5 sm:row-span-2 sm:row-start-1 ${filtered ? "bg-selection" : ""}`}>
                <SlidersHorizontal size={16} aria-hidden="true" />{filtered ? "Filtros ativos" : "Filtrar"}
              </button>
            ) : null}
          </header>
          <div id="agenda-filters" hidden={!filtersOpen || eventsQuery.isPlaceholderData || !eventsQuery.isSuccess || (types.length < 2 && locations.length < 2)} className="grid min-w-0 gap-2 sm:grid-cols-2">
            {types.length > 1 ? <label className="min-w-0 text-sm font-semibold">Tipo de evento
              <select className={`${fieldClasses.md} mt-1`} value={selectedType} onChange={event => setFilters({ date: selectedKey, type: event.target.value, location: selectedLocation })}>
                <option value="">Todos os tipos</option>
                {types.map(type => <option key={type} value={type}>{publicEventTypeLabels[type]}</option>)}
              </select>
            </label> : null}
            {locations.length > 1 ? <label className="min-w-0 text-sm font-semibold">Local
              <select className={`${fieldClasses.md} mt-1`} value={selectedLocation} onChange={event => setFilters({ date: selectedKey, type: selectedType, location: event.target.value })}>
                <option value="">Todos os locais</option>
                {locations.map(location => <option key={location} value={location}>{location}</option>)}
              </select>
            </label> : null}
          </div>
          <div aria-busy={eventsQuery.isFetching}>
            {loadingDay ? (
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
            ) : filtered && !visibleEvents.length ? (
              <EmptyState variant="inline" title="Nenhum evento com estes filtros" action={<button type="button" className={buttonClasses.ghost.md} onClick={() => { setFilters({ date: selectedKey, type: "", location: "" }); filterTrigger.current?.focus(); }}>Limpar filtros</button>} />
            ) : (
              <AgendaDayTimeline events={visibleEvents} now={now} dayFinished={dayFinished} onSelect={setSelectedEvent} />
            )}
          </div>
          {nextDate ? <button type="button" onClick={() => { focusSelectedDay.current = true; selectDate(nextDate); }} className="flex min-h-11 w-fit items-center gap-3 rounded-lg px-2 py-1 text-left text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"><span>Próxima data com eventos <span className="block text-sm font-medium text-muted">{formatSelectedDate(nextDate)}</span></span><ChevronRight size={16} aria-hidden="true" className="shrink-0" /></button> : null}
        </section>
      </div>

      <AgendaEventDetails event={selectedEvent} onClose={closeDetails} tenantSlug={tenantSlug} locationContext={[tenantQuery.data?.name, tenantQuery.data?.cidade, tenantQuery.data?.estado].filter(Boolean).join(", ")} />
    </main>
  );
}
