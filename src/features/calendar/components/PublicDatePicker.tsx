import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { getAdminTenantEvents, getTenantEvents } from '../../../shared/api/events';
import { IconButton } from '../../../shared/components/IconButton';
import { addDays, getEventCountsByDate, getMonthGrid, getWeekDays, isSameDay, startOfWeek, toDateKey } from '../calendar.utils';

type View = 'week' | 'month';
type Props = {
  tenantSlug: string;
  today: Date;
  selectedDate: Date;
  displayedDate: Date;
  onSelectDate: (date: Date) => void;
  onNavigateDate: (date: Date) => void;
  scope?: 'public' | 'admin';
};

const fullDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' });
const shortDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const viewStorageKeys = {
  public: 'paroquial-public-calendar-view',
  admin: 'paroquial-admin-calendar-view',
} as const;

export function PublicDatePicker({ tenantSlug, today, selectedDate, displayedDate, onSelectDate, onNavigateDate, scope = 'public' }: Props) {
  const viewStorageKey = viewStorageKeys[scope];
  const [view, setView] = useState<View>(() => {
    try {
      const saved = sessionStorage.getItem(viewStorageKey);
      if (saved === 'week' || saved === 'month') return saved;
    } catch { /* A preferência é opcional quando o armazenamento está indisponível. */ }
    return window.matchMedia('(min-width: 1024px)').matches ? 'month' : 'week';
  });
  const [focusedKey, setFocusedKey] = useState(toDateKey(selectedDate));
  const gridRef = useRef<HTMLDivElement>(null);
  const focusAfterNavigation = useRef(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const cells = view === 'month'
    ? getMonthGrid(displayedDate, false)
    : getWeekDays(displayedDate).map((date) => ({ date, adjacent: false }));
  const rangeStart = toDateKey(cells[0].date);
  const rangeEnd = toDateKey(cells[cells.length - 1].date);
  const eventsQuery = useQuery({
    queryKey: scope === 'admin'
      ? ['admin', 'events', tenantSlug, rangeStart, rangeEnd]
      : ['events', tenantSlug, rangeStart, rangeEnd],
    queryFn: ({ signal }) => scope === 'admin'
      ? getAdminTenantEvents(tenantSlug, rangeStart, rangeEnd, signal)
      : getTenantEvents(tenantSlug, rangeStart, rangeEnd, signal),
    enabled: Boolean(tenantSlug),
  });
  const counts = getEventCountsByDate(eventsQuery.data ?? []);
  const focusedIsVisible = cells.some(({ date }) => toDateKey(date) === focusedKey);
  const selectedIsVisible = cells.some(({ date }) => isSameDay(date, selectedDate));
  const tabStop = focusedIsVisible ? focusedKey : selectedIsVisible ? toDateKey(selectedDate) : rangeStart;
  const first = cells[0].date;
  const last = cells[cells.length - 1].date;
  const crossesMonth = view === 'week' && first.getMonth() !== last.getMonth();
  const month = displayedDate.toLocaleDateString('pt-BR', { month: 'long' });
  const period = crossesMonth
    ? `${shortDate.format(first).replace('.', '')} – ${shortDate.format(last).replace('.', '')}`
    : month.charAt(0).toUpperCase() + month.slice(1);
  const year = crossesMonth && first.getFullYear() !== last.getFullYear()
    ? `${first.getFullYear()} / ${last.getFullYear()}`
    : displayedDate.getFullYear();

  useEffect(() => {
    if (!focusAfterNavigation.current) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focusedKey}"]`)?.focus();
    focusAfterNavigation.current = false;
  }, [focusedKey, rangeStart, rangeEnd]);

  function changeView(next: View) {
    setView(next);
    onNavigateDate(selectedDate);
    setFocusedKey(toDateKey(selectedDate));
    try { sessionStorage.setItem(viewStorageKey, next); } catch { /* O calendário funciona sem persistência. */ }
  }

  function changePeriod(amount: number) {
    onNavigateDate(view === 'week'
      ? addDays(displayedDate, amount * 7)
      : new Date(displayedDate.getFullYear(), displayedDate.getMonth() + amount, 1));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    let next: Date | null = null;
    if (event.key === 'ArrowLeft') next = addDays(date, -1);
    if (event.key === 'ArrowRight') next = addDays(date, 1);
    if (event.key === 'ArrowUp') next = addDays(date, -7);
    if (event.key === 'ArrowDown') next = addDays(date, 7);
    if (event.key === 'Home') next = startOfWeek(date);
    if (event.key === 'End') next = addDays(startOfWeek(date), 6);
    if (!next) return;
    event.preventDefault();
    focusAfterNavigation.current = true;
    setFocusedKey(toDateKey(next));
    if (toDateKey(next) < rangeStart || toDateKey(next) > rangeEnd) onNavigateDate(next);
  }

  return (
    <div className="min-w-0 rounded-2xl border border-line bg-surface px-1 py-2 sm:px-3">
      <header className="flex items-center justify-between gap-1">
        <div aria-live="polite" aria-atomic="true" className="min-w-0 pl-2">
          <h2 className="m-0 font-display text-[1.375rem] font-medium leading-tight text-ink">{period} <span className="font-sans text-sm font-medium text-muted">{crossesMonth ? '' : 'de '}{year}</span></h2>
        </div>
        <div className="flex shrink-0">
          <IconButton onClick={() => changePeriod(-1)} label={view === 'week' ? 'Semana anterior' : 'Mês anterior'} icon={ChevronLeft} tone="primary" />
          <IconButton onClick={() => changePeriod(1)} label={view === 'week' ? 'Próxima semana' : 'Próximo mês'} icon={ChevronRight} tone="primary" />
        </div>
      </header>

      <div className="mb-2 flex flex-wrap items-center gap-x-1 px-1">
        <div role="group" aria-label="Visualização do calendário" className="inline-flex">
          {(['week', 'month'] as const).map((option) => <button key={option} type="button" aria-pressed={view === option} onClick={() => changeView(option)} className={`relative isolate min-h-11 min-w-11 rounded-lg px-2 text-sm transition-colors before:absolute before:inset-x-0 before:inset-y-1 before:-z-10 before:rounded-lg focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${view === option ? 'font-bold text-primary before:bg-selection' : 'font-medium text-muted hover:text-primary'}`}>{option === 'week' ? 'Semana' : 'Mês'}</button>)}
        </div>
        <span className="ml-auto flex items-center gap-1 text-xs text-muted">
          {eventsQuery.isPending ? <span role="status">Consultando…</span> : !eventsQuery.isError ? <><span aria-hidden="true" className="size-1 rounded-full bg-primary" />Com eventos</> : null}
        </span>
        <button type="button" onClick={() => onSelectDate(today)} className="min-h-11 min-w-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">Hoje</button>
      </div>

      <div aria-hidden="true" className="mb-1 grid grid-cols-7">{weekdays.map((label) => <span key={label} className="text-center text-xs font-semibold text-muted">{label}</span>)}</div>
      <div ref={gridRef} role="grid" aria-label={view === 'month' ? 'Calendário mensal' : 'Calendário semanal'} className={`touch-pan-y motion-safe:transition-[height] motion-safe:duration-200 [interpolate-size:allow-keywords] [overflow:clip] [overflow-clip-margin:3px] ${view === "week" ? "h-11" : "h-auto"}`}
        onPointerDown={(event) => { if (event.pointerType === 'touch') touchStart.current = { x: event.clientX, y: event.clientY }; }}
        onPointerCancel={() => { touchStart.current = null; }}
        onPointerUp={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start) return;
          const deltaX = event.clientX - start.x;
          if (Math.abs(deltaX) < 42 || Math.abs(deltaX) <= Math.abs(event.clientY - start.y)) return;
          suppressClick.current = true;
          changePeriod(deltaX > 0 ? -1 : 1);
          window.setTimeout(() => { suppressClick.current = false; }, 0);
        }}>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <div key={row} role="row" className="grid grid-cols-7">
            {cells.slice(row * 7, row * 7 + 7).map(({ date, adjacent }) => {
              const key = toDateKey(date);
              const selected = isSameDay(date, selectedDate);
              const isToday = isSameDay(date, today);
              const count = counts.get(key) ?? 0;
              const countLabel = eventsQuery.isError ? 'eventos indisponíveis' : eventsQuery.isPending ? 'consultando eventos' : count ? `${count} ${count === 1 ? 'evento' : 'eventos'}` : 'sem eventos';
              return <div key={key} role="gridcell" aria-selected={selected}>
                <button type="button" data-date={key} tabIndex={key === tabStop ? 0 : -1} aria-current={isToday ? 'date' : undefined} aria-label={`${fullDate.format(date)}${isToday ? ', hoje' : ''}${selected ? ', selecionado' : ''}${adjacent ? ', mês adjacente' : ''}, ${countLabel}`} onFocus={() => setFocusedKey(key)} onKeyDown={(event) => handleKeyDown(event, date)} onClick={() => { if (!suppressClick.current) onSelectDate(date); }} className={`mx-auto flex min-h-11 w-full max-w-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${selected ? 'bg-primary text-white' : adjacent ? 'text-muted hover:bg-selection' : 'text-ink hover:bg-selection'}`}>
                  <span className={`text-base leading-6 tabular-nums ${selected ? 'font-extrabold' : 'font-semibold'} ${isToday ? 'underline decoration-current decoration-2 underline-offset-2' : ''}`}>{date.getDate()}</span>
                  <span aria-hidden="true" className="flex h-2 items-center">
                    {count > 0 ? <span className={`size-1 rounded-full ${selected ? 'bg-white' : 'bg-primary/75'}`} /> : null}
                  </span>
                </button>
              </div>;
            })}
          </div>
        ))}
      </div>

      {eventsQuery.isError ? <div className="mt-3 px-1"><p role="status" className="m-0 text-[13px] text-muted">Não foi possível consultar os eventos deste período.</p><button type="button" onClick={() => void eventsQuery.refetch()} className="min-h-11 text-sm font-bold text-primary hover:underline">Tentar novamente</button></div> : null}
    </div>
  );
}
