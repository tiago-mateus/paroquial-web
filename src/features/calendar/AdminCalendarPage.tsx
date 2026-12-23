import { recordCreation } from "../admin/dashboard/activation";
import type { CommercialStatus } from "../admin/dashboard/useCommercialStatus";
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getTenantChurches } from '../../shared/api/churches';
import type { CalendarEvent, CreateEventRequest } from '../../shared/api/events';
import {
  createEvent,
  deleteEvent,
  getAdminTenantEvents,
  updateEvent,
} from '../../shared/api/events';
import { ErrorState } from '../../shared/components/PageState';
import { shiftDateKey } from '../../shared/lib/parishTime';
import { buttonClasses, fieldClasses } from '../../shared/styles/controls';
import { AdminCreateAction } from '../admin/AdminCreateAction';
import { AdminPage, AdminPageContent } from '../admin/AdminPage';
import { AdminSectionTabs } from '../admin/AdminSectionTabs';
import { EventListSkeleton } from '../events/EventListSkeleton';
import { getPublicEventDate, hasEventFinished, publicEventTypeLabels } from '../events/event.utils';
import { useNow } from '../events/useNow';
import { AdminEventList } from './admin/components/AdminEventList';
import {
  AdminEventFormDialog,
  type EventEditor,
  type EventFormError,
} from './admin/components/AdminEventFormDialog';
import { DeleteEventDialog } from './admin/components/DeleteEventDialog';
import {
  endOfMonth,
  formatSelectedDate,
  getParishToday,
  getPublicEventsForDate,
  isSameDay,
  parseDateKey,
  startOfMonth,
  toDateKey,
} from './calendar.utils';
import { PublicDatePicker } from './components/PublicDatePicker';

export function AdminCalendarPage() {
  const { tenantSlug = '' } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const now = useNow();
  const today = getParishToday(now);
  const dateParam = searchParams.get('date');
  const selectedDate = parseDateKey(dateParam) ?? today;
  const selectedKey = toDateKey(selectedDate);
  const todayKey = toDateKey(today);

  const dayHeading = useRef<HTMLHeadingElement>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const focusSelectedDay = useRef(false);
  const displayedMonth = startOfMonth(selectedDate);
  const monthStart = toDateKey(displayedMonth);
  const monthEnd = toDateKey(endOfMonth(displayedMonth));

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({ date: '', type: '', location: '' });
  const [calendarCursor, setCalendarCursor] = useState<{ selectedKey: string; date: Date } | null>(null);
  const displayedDate = calendarCursor?.selectedKey === selectedKey ? calendarCursor.date : selectedDate;

  const [editor, setEditor] = useState<EventEditor | null>(null);
  const [closingDialog, setClosingDialog] = useState(false);
  const dialogContainerRef = useRef<HTMLDivElement>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<CalendarEvent | null>(null);
  const [offline, setOffline] = useState(() => !navigator.onLine);

  const actionParam = searchParams.get('action');
  const handledActionRef = useRef<string | null>(null);
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const restoreCreateFocusRef = useRef(false);

  useEffect(() => {
    const updateConnection = () => setOffline(!navigator.onLine);
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  useEffect(() => {
    if (actionParam !== 'new' && dateParam !== selectedKey) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set('date', selectedKey);
          return next;
        },
        { replace: true },
      );
    }
  }, [actionParam, dateParam, selectedKey, setSearchParams]);

  useEffect(() => {
    if (!focusSelectedDay.current) return;
    focusSelectedDay.current = false;
    dayHeading.current?.focus();
  }, [selectedKey]);

  useEffect(() => {
    if (actionParam !== 'new') return;
    const actionKey = `${actionParam}:${dateParam ?? ''}`;
    if (handledActionRef.current === actionKey) return;
    handledActionRef.current = actionKey;
    restoreCreateFocusRef.current = true;
    setEditor({ kind: 'create', date: parseDateKey(dateParam) ?? today });
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('action');
    nextParams.set('date', selectedKey);
    setSearchParams(nextParams, { replace: true });
  }, [actionParam, dateParam, searchParams, selectedKey, setSearchParams, today]);

  const eventsQuery = useQuery({
    queryKey: ['admin', 'events', tenantSlug, monthStart, monthEnd],
    queryFn: ({ signal }) => getAdminTenantEvents(tenantSlug, monthStart, monthEnd, signal),
    enabled: Boolean(tenantSlug),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === tenantSlug ? previous : undefined,
  });

  const churchesQuery = useQuery({
    queryKey: ['churches', tenantSlug],
    queryFn: () => getTenantChurches(tenantSlug),
    enabled: Boolean(tenantSlug),
    retry: false,
  });

  const refreshEvents = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['commercial', tenantSlug] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'events', tenantSlug] }),
      queryClient.invalidateQueries({ queryKey: ['events', tenantSlug] }),
    ]);
  }, [queryClient, tenantSlug]);

  const createMutation = useMutation({
    mutationFn: (input: CreateEventRequest) => createEvent(tenantSlug, input),
    onSuccess: refreshEvents,
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreateEventRequest }) =>
      updateEvent(tenantSlug, id, input),
    onSuccess: refreshEvents,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEvent(tenantSlug, id),
    onSuccess: refreshEvents,
  });

  const churches = useMemo(() => churchesQuery.data ?? [], [churchesQuery.data]);
  const churchesStatus = churchesQuery.isLoading ? 'loading' : churchesQuery.isError ? 'error' : 'ready';
  const resetCreate = createMutation.reset;
  const resetUpdate = updateMutation.reset;
  useEffect(() => {
    if (!editor) return;
    resetCreate();
    resetUpdate();
  }, [editor, resetCreate, resetUpdate]);

  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);
  const requestedEvent = searchParams.get('event');
  const [requestedEventMissing, setRequestedEventMissing] = useState(false);
  useEffect(() => {
    if (!requestedEvent || !eventsQuery.isSuccess || eventsQuery.isPlaceholderData) return;
    const match = events.find((event) => event.occurrenceId === requestedEvent);
    setRequestedEventMissing(!match);
    if (match) setEditor({ kind: 'edit', event: match });
    const next = new URLSearchParams(searchParams);
    next.delete('event');
    setSearchParams(next, { replace: true });
  }, [requestedEvent, events, eventsQuery.isSuccess, eventsQuery.isPlaceholderData, searchParams, setSearchParams]);

  const selectedEvents = useMemo(
    () => getPublicEventsForDate(events, selectedKey),
    [events, selectedKey],
  );
  const types = [...new Set(selectedEvents.map((event) => event.type))].filter((type) =>
    Object.hasOwn(publicEventTypeLabels, type),
  );
  const locations = [
    ...new Set(selectedEvents.map((event) => event.location?.trim() ?? '').filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const selectedType = filters.date === selectedKey ? types.find((type) => type === filters.type) ?? '' : '';
  const selectedLocation =
    filters.date === selectedKey && locations.includes(filters.location) ? filters.location : '';
  const filtered = Boolean(selectedType || selectedLocation);
  const visibleEvents = filtered
    ? selectedEvents.filter(
        (event) =>
          (!selectedType || event.type === selectedType) &&
          (!selectedLocation || (event.location?.trim() ?? '') === selectedLocation),
      )
    : selectedEvents;

  const dayFinished =
    selectedEvents.length > 0 && selectedEvents.every((event) => hasEventFinished(event, now));
  const findNextDay =
    eventsQuery.isSuccess && !eventsQuery.isPlaceholderData && (dayFinished || selectedEvents.length === 0);
  const dayAfterSelection = shiftDateKey(selectedKey, 1);
  const nextStart = dayAfterSelection < todayKey ? todayKey : dayAfterSelection;
  const nextEnd = shiftDateKey(nextStart, 29);
  const nextEvents = useQuery({
    queryKey: ['admin', 'events', tenantSlug, nextStart, nextEnd],
    queryFn: ({ signal }) => getAdminTenantEvents(tenantSlug, nextStart, nextEnd, signal),
    enabled: Boolean(tenantSlug) && findNextDay,
    retry: false,
  });
  const nextKey =
    findNextDay && nextEvents.isSuccess
      ? nextEvents.data.reduce<string | null>((earliest, event) => {
          const key = getPublicEventDate(event.start);
          return key && key >= nextStart && key <= nextEnd && !hasEventFinished(event, now) && (!earliest || key < earliest)
            ? key
            : earliest;
        }, null)
      : null;
  const nextDate = parseDateKey(nextKey);

  const loadingDay = eventsQuery.isLoading || eventsQuery.isPlaceholderData;
  const daySummary = loadingDay
    ? 'Carregando eventos…'
    : eventsQuery.isError
      ? 'Programação indisponível'
      : filtered
        ? `${visibleEvents.length} de ${selectedEvents.length} eventos`
        : dayFinished
          ? 'Programação encerrada'
          : selectedEvents.length === 0
            ? 'Nenhum evento'
            : `${selectedEvents.length} ${selectedEvents.length === 1 ? 'evento' : 'eventos'}`;

  const canFilter =
    eventsQuery.isSuccess && !eventsQuery.isPlaceholderData && (types.length > 1 || locations.length > 1);

  const selectDate = (date: Date) => {
    setCalendarCursor(null);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('date', toDateKey(date));
      return next;
    });
  };

  const openCreateFromToolbar = () => {
    restoreCreateFocusRef.current = true;
    setEditor({ kind: 'create', date: selectedDate });
  };
  const openDuplicate = (event: CalendarEvent) =>
    setEditor({ kind: 'create', date: new Date(event.start), source: event });
  const editEvent = (event: CalendarEvent) => setEditor({ kind: 'edit', event });
  const requestDelete = (event: CalendarEvent) => {
    deleteMutation.reset();
    setDeleteCandidate(event);
  };
  const clearFilters = () => {
    setFilters({ date: selectedKey, type: '', location: '' });
    filterTrigger.current?.focus();
  };

  const mutationError = createMutation.error ?? updateMutation.error;
  const formError = useMemo(() => toEventFormError(mutationError), [mutationError]);

  useEffect(() => {
    if (editor || actionParam === 'new' || !restoreCreateFocusRef.current) return;
    createButtonRef.current?.focus({ preventScroll: true });
    restoreCreateFocusRef.current = false;
  }, [actionParam, editor]);

  async function saveEvent(input: CreateEventRequest) {
    if (!editor) return;
    const id = toast.loading('Salvando…');
    try {
      if (editor.kind === 'create') {
        const commercial = queryClient.getQueryData<CommercialStatus>(["commercial", tenantSlug]);
        await createMutation.mutateAsync(input);
        recordCreation(tenantSlug, commercial, "event");
      } else {
        await updateMutation.mutateAsync({ id: editor.event.sourceId || editor.event.id, input });
      }
      const createdDate = editor.kind === 'create' ? parseDateKey(input.start.slice(0, 10)) : null;
      await finishDialog();
      if (editor.kind === "create" && searchParams.get("inicio") === "agenda") {
        flushSync(() => setEditor(null));
        toast.success("Celebração cadastrada. Confira a agenda na prévia.", { id });
        navigate(`/${tenantSlug}/admin`, { replace: true, state: { preview: "calendar" } });
        return;
      }
      setEditor(null);
      if (createdDate && toDateKey(createdDate) !== selectedKey) {
        selectDate(createdDate);
      }
      toast.success(
        editor.kind === 'edit' ? 'Alterações salvas' : editor.source ? 'Evento duplicado' : 'Evento criado',
        { id, duration: 2000 },
      );
    } catch {
      toast.dismiss(id);
    } finally {
      setClosingDialog(false);
    }
  }

  async function confirmDelete() {
    if (!deleteCandidate) return;
    const id = toast.loading('Excluindo…');
    try {
      await deleteMutation.mutateAsync(deleteCandidate.sourceId || deleteCandidate.id);
      await finishDialog();
      setDeleteCandidate(null);
      setEditor(null);
      toast.success('Evento excluído', { id, description: deleteCandidate.title, duration: 2000 });
    } catch {
      toast.dismiss(id);
    } finally {
      setClosingDialog(false);
    }
  }

  async function finishDialog() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    setClosingDialog(true);
    const panels =
      dialogContainerRef.current?.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? [];
    await Promise.all(
      Array.from(panels, async (panel) => {
        if (!panel.animate) return;
        const animation = panel.animate(
          [
            { opacity: 1, transform: 'translateY(0)' },
            { opacity: 0, transform: 'translateY(12px)' },
          ],
          { duration: 100, easing: 'ease-in', fill: 'forwards' },
        );
        const backdrop = panel.parentElement?.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 100,
          fill: 'forwards',
        });
        await Promise.all([animation.finished.catch(() => {}), backdrop?.finished.catch(() => {})]);
      }),
    );
  }

  const isTodaySelected = isSameDay(selectedDate, today);

  return (
    <AdminPage
      className="agenda-page bg-canvas max-w-full overflow-x-clip"
      header={<AdminSectionTabs compact />}
    >
      <h1 className="sr-only">Agenda</h1>
      <AdminPageContent
        width="wide"
        className="agenda-page-content max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 md:px-6 lg:pb-8 xl:px-8"
      >
        {requestedEventMissing ? (
          <p role="status" className="mx-auto m-0 w-full max-w-6xl text-sm text-warning">
            Este compromisso não está mais disponível. Confira a programação abaixo.
          </p>
        ) : null}
        {offline ? (
          <p
            role="status"
            className="agenda-offline-notice mx-auto m-0 w-full max-w-6xl border-b border-line pb-3 text-sm leading-6 text-accent-ink"
          >
            Você está sem conexão. A programação já carregada continua disponível. Reconecte-se para salvar alterações.
          </p>
        ) : null}

        <div className="mx-auto grid w-full max-w-6xl items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-10">
          <section className="min-w-0 lg:col-start-2 lg:row-start-1" aria-label="Navegação da agenda">
            <PublicDatePicker
              scope="admin"
              tenantSlug={tenantSlug}
              today={today}
              selectedDate={selectedDate}
              displayedDate={displayedDate}
              onSelectDate={selectDate}
              onNavigateDate={(date) => setCalendarCursor({ selectedKey, date })}
            />
          </section>

          <section className="grid min-w-0 gap-2 lg:col-start-1 lg:row-start-1" aria-labelledby="selected-date-title">
            <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 sm:pb-1">
              <h2
                ref={dayHeading}
                id="selected-date-title"
                tabIndex={-1}
                className="col-span-2 m-0 scroll-mt-5 min-[440px]:col-span-1 font-display text-[1.375rem] font-medium leading-tight text-ink [overflow-wrap:anywhere] sm:text-3xl"
              >
                {formatSelectedDate(selectedDate)}
              </h2>
              <p className="col-start-1 row-start-2 m-0 text-sm leading-6 text-muted" aria-live="polite">
                {(isTodaySelected ? 'Hoje · ' : '') + daySummary}
              </p>
              <div className="col-start-2 row-start-2 flex items-center gap-2 justify-self-end min-[440px]:row-span-2 min-[440px]:row-start-1">
                {canFilter ? (
                  <button
                    ref={filterTrigger}
                    type="button"
                    aria-expanded={filtersOpen}
                    aria-controls="agenda-filters"
                    onClick={() => setFiltersOpen((open) => !open)}
                    className={`${buttonClasses.ghost.md} px-2.5 ${filtered ? 'bg-selection' : ''}`}
                  >
                    <SlidersHorizontal size={16} aria-hidden="true" />
                    {filtered ? 'Filtros ativos' : 'Filtrar'}
                  </button>
                ) : null}
                <AdminCreateAction
                  label="Novo evento"
                  showMobileLabel
                  onClick={openCreateFromToolbar}
                  buttonRef={createButtonRef}
                  mobileHidden={Boolean(editor || deleteCandidate)}
                />
              </div>
            </header>

            <div
              id="agenda-filters"
              hidden={!filtersOpen || !canFilter}
              className="grid min-w-0 gap-2 sm:grid-cols-2"
            >
              {types.length > 1 ? (
                <label className="min-w-0 text-sm font-semibold">
                  Tipo de evento
                  <select
                    className={`${fieldClasses.md} mt-1`}
                    value={selectedType}
                    onChange={(event) =>
                      setFilters({ date: selectedKey, type: event.target.value, location: selectedLocation })
                    }
                  >
                    <option value="">Todos os tipos</option>
                    {types.map((type) => (
                      <option key={type} value={type}>
                        {publicEventTypeLabels[type]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {locations.length > 1 ? (
                <label className="min-w-0 text-sm font-semibold">
                  Local
                  <select
                    className={`${fieldClasses.md} mt-1`}
                    value={selectedLocation}
                    onChange={(event) =>
                      setFilters({ date: selectedKey, type: selectedType, location: event.target.value })
                    }
                  >
                    <option value="">Todos os locais</option>
                    {locations.map((location) => (
                      <option key={location} value={location}>
                        {location}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>

            <div aria-busy={eventsQuery.isFetching}>
              {loadingDay ? (
                <EventListSkeleton />
              ) : eventsQuery.isError ? (
                <ErrorState
                  title="Não foi possível carregar a agenda"
                  description="Verifique sua conexão e tente novamente."
                  action={
                    <button
                      type="button"
                      onClick={() => void eventsQuery.refetch()}
                      className="min-h-11 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-hover"
                    >
                      Tentar novamente
                    </button>
                  }
                />
              ) : (
                <AdminEventList
                  events={visibleEvents}
                  now={now}
                  dayFinished={dayFinished}
                  isFiltered={filtered}
                  emptyScope="day"
                  onEdit={editEvent}
                  onDuplicate={openDuplicate}
                  onDelete={requestDelete}
                  onCreate={openCreateFromToolbar}
                  onClearFilters={clearFilters}
                />
              )}
            </div>

            {nextDate ? (
              <button
                type="button"
                onClick={() => {
                  focusSelectedDay.current = true;
                  selectDate(nextDate);
                }}
                className="flex min-h-11 w-fit items-center gap-3 rounded-lg px-2 py-1 text-left text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"
              >
                <span>
                  Próxima data com eventos{' '}
                  <span className="block text-sm font-medium text-muted">{formatSelectedDate(nextDate)}</span>
                </span>
                <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
              </button>
            ) : null}
          </section>
        </div>
      </AdminPageContent>

      <div ref={dialogContainerRef}>
        {editor ? (
          <AdminEventFormDialog
            editor={editor}
            churches={churches}
            churchesStatus={churchesStatus}
            pending={createMutation.isPending || updateMutation.isPending || closingDialog}
            error={formError}
            onClose={() => setEditor(null)}
            onSubmit={saveEvent}
            onDelete={() => {
              deleteMutation.reset();
              if (editor?.kind === 'edit') setDeleteCandidate(editor.event);
            }}
          />
        ) : null}
        <DeleteEventDialog
          event={deleteCandidate}
          pending={deleteMutation.isPending || closingDialog}
          error={deleteMutation.isError}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={() => void confirmDelete()}
        />
      </div>
    </AdminPage>
  );
}

/** apiFetch lança o corpo ApiError (objeto simples), não uma instância de Error. */
function toEventFormError(error: unknown): EventFormError | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const { message, fields } = error as { message?: unknown; fields?: unknown };
  return {
    message: typeof message === 'string' ? message : '',
    fields: fields && typeof fields === 'object' ? (fields as Record<string, string[]>) : undefined,
  };
}
