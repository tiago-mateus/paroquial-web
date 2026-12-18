import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Clock,
  Copy,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { type FormEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { getTenant, type ConfessionScheduleItem } from "../../shared/api/tenants";
import { IconButton } from "../../shared/components/IconButton";
import { EmptyState, ErrorState } from "../../shared/components/PageState";
import { classNames } from "../../shared/lib/classNames";
import { buttonClasses } from "../../shared/styles/controls";
import { EventList } from "../events/EventList";
import { EventListSkeleton } from "../events/EventListSkeleton";
import { eventRowGeometry } from "../events/eventListStyles";
import { AdminActionMenu, type AdminMenuAction } from "./AdminActionMenu";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { AdminCreateAction } from "./AdminCreateAction";
import { fieldClassName, fieldErrorClassName, labelClassName } from "./AdminFormStyles";
import { AdminNotice } from "./AdminNotice";
import { AdminPage, AdminPageContent } from "./AdminPage";
import { AdminSectionTabs } from "./AdminSectionTabs";
import { DiscardChangesDialog, UnsavedChanges } from "./UnsavedChanges";
import { validateConfessionSchedule } from "./confessionSchedule";
import { updateTenantFields } from "./updateTenantFields";

type ScheduleEditor =
  | { kind: "create"; source?: ConfessionScheduleItem }
  | { kind: "edit"; index: number; item: ConfessionScheduleItem };

type ScheduleFormValues = {
  dayLabel: string;
  startTime: string;
  endTime: string;
};

const periodPresets = [
  "Quarta a sexta",
  "Terça a sexta",
  "Quinta e sexta",
  "Sábado",
  "Domingo",
  "Antes das missas",
] as const;

const durationPresets = [
  { label: "1h", minutes: 60 },
  { label: "1h30", minutes: 90 },
  { label: "2h", minutes: 120 },
  { label: "3h", minutes: 180 },
] as const;

export function AdminSchedulesPage() {
  const { tenantSlug = "" } = useParams();
  const queryClient = useQueryClient();
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const restoreCreateFocusRef = useRef(false);

  const [editor, setEditor] = useState<ScheduleEditor | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ["tenant", tenantSlug],
    queryFn: () => getTenant(tenantSlug),
    enabled: Boolean(tenantSlug),
    refetchOnWindowFocus: false,
  });

  const items = useMemo(() => query.data?.confessionSchedule ?? [], [query.data?.confessionSchedule]);

  const saveMutation = useMutation({
    mutationFn: (nextItems: ConfessionScheduleItem[]) =>
      updateTenantFields(tenantSlug, { confessionSchedule: nextItems }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tenant", tenantSlug] });
    },
  });

  useEffect(() => {
    if (editor || !restoreCreateFocusRef.current) return;
    createButtonRef.current?.focus({ preventScroll: true });
    restoreCreateFocusRef.current = false;
  }, [editor]);

  const openCreate = () => {
    saveMutation.reset();
    restoreCreateFocusRef.current = true;
    setEditor({ kind: "create" });
  };

  const openEdit = (index: number) => {
    const item = items[index];
    if (!item) return;
    saveMutation.reset();
    setEditor({ kind: "edit", index, item });
  };

  const openDuplicate = (item: ConfessionScheduleItem) => {
    saveMutation.reset();
    setEditor({ kind: "create", source: item });
  };

  const requestDelete = (index: number) => {
    saveMutation.reset();
    setDeleteIndex(index);
  };

  async function moveSchedule(from: number, to: number) {
    if (to < 0 || to >= items.length || saveMutation.isPending) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    try {
      await saveMutation.mutateAsync(next);
      toast.success("Ordem atualizada", { duration: 1800 });
    } catch {
      toast.error("Não foi possível reordenar. Tente novamente.");
    }
  }

  async function handleSaveDialog(value: ScheduleFormValues) {
    if (!editor) return;
    const clean: ConfessionScheduleItem = {
      dayLabel: value.dayLabel.trim(),
      startTime: value.startTime,
      endTime: value.endTime,
    };
    const next =
      editor.kind === "edit"
        ? items.map((item, idx) => (idx === editor.index ? clean : item))
        : [...items, clean];

    await saveMutation.mutateAsync(next);
    const kind = editor.kind;
    const duplicated = editor.kind === "create" && Boolean(editor.source);
    setEditor(null);
    toast.success(
      kind === "edit" ? "Horário atualizado" : duplicated ? "Horário duplicado" : "Horário adicionado",
      { duration: 2000 },
    );
  }

  async function confirmDelete() {
    if (deleteIndex === null) return;
    const target = items[deleteIndex];
    const next = items.filter((_, idx) => idx !== deleteIndex);
    await saveMutation.mutateAsync(next);
    setDeleteIndex(null);
    setEditor(null);
    toast.success("Horário excluído", {
      description: target?.dayLabel,
      duration: 2000,
    });
  }

  const summary = query.isLoading
    ? "Carregando horários…"
    : query.isError
      ? "Programação indisponível"
      : items.length === 0
        ? "Nenhum horário fixo publicado"
        : `${items.length} ${items.length === 1 ? "horário fixo publicado" : "horários fixos publicados"}`;

  const deleteCandidate = deleteIndex !== null ? items[deleteIndex] : null;

  return (
    <AdminPage
      className="bg-canvas max-w-full overflow-x-clip"
      header={<AdminSectionTabs compact />}
    >
      <h1 className="sr-only">Horários de confissão</h1>
      <AdminPageContent
        width="wide"
        className="max-w-none gap-4 px-3 pt-3 pb-20 sm:px-6 sm:pt-5 md:px-6 lg:pb-8 xl:px-8"
      >
        <div className="mx-auto grid w-full max-w-6xl items-start">
          <section className="grid w-full max-w-3xl min-w-0 gap-2" aria-labelledby="confessions-heading">
            <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 sm:pb-1">
              <h2
                id="confessions-heading"
                className="col-span-2 m-0 min-[440px]:col-span-1 font-display text-[1.375rem] font-medium leading-tight text-ink sm:text-3xl"
              >
                Confissões
              </h2>
              <p className="col-start-1 row-start-2 m-0 text-sm leading-6 text-muted" aria-live="polite">
                {summary}
              </p>
              <div className="col-start-2 row-start-2 flex items-center gap-2 justify-self-end min-[440px]:row-span-2 min-[440px]:row-start-1">
                <AdminCreateAction
                  label="Novo horário"
                  showMobileLabel
                  onClick={openCreate}
                  buttonRef={createButtonRef}
                  mobileHidden={Boolean(editor || deleteIndex !== null)}
                />
              </div>
            </header>

            <div aria-busy={query.isFetching}>
              {query.isLoading ? (
                <EventListSkeleton count={2} label="Carregando horários…" />
              ) : query.isError ? (
                <ErrorState
                  title="Não foi possível carregar os horários"
                  description="Verifique sua conexão e tente novamente."
                  action={
                    <button
                      type="button"
                      onClick={() => void query.refetch()}
                      className="min-h-11 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-hover"
                    >
                      Tentar novamente
                    </button>
                  }
                />
              ) : items.length === 0 ? (
                <EmptyState
                  icon={<CalendarClock size={20} />}
                  title="Sem horários publicados"
                  compact
                  variant="inline"
                  action={
                    <button type="button" onClick={openCreate} className={buttonClasses.ghost.md}>
                      <Plus size={16} aria-hidden="true" />
                      Adicionar horário
                    </button>
                  }
                />
              ) : (
                <EventList label="Horários de confissão">
                  {items.map((item, index) => (
                    <li key={`${item.dayLabel}-${item.startTime}-${item.endTime}-${index}`}>
                      <ConfessionScheduleRow
                        item={item}
                        canMoveUp={index > 0}
                        canMoveDown={index < items.length - 1}
                        onEdit={() => openEdit(index)}
                        onDuplicate={() => openDuplicate(item)}
                        onMoveUp={() => void moveSchedule(index, index - 1)}
                        onMoveDown={() => void moveSchedule(index, index + 1)}
                        onDelete={() => requestDelete(index)}
                      />
                    </li>
                  ))}
                </EventList>
              )}
            </div>
          </section>
        </div>
      </AdminPageContent>

      {editor ? (
        <ConfessionScheduleFormDialog
          editor={editor}
          pending={saveMutation.isPending}
          error={saveMutation.isError && deleteIndex === null}
          onClose={() => setEditor(null)}
          onSubmit={handleSaveDialog}
          onDelete={
            editor.kind === "edit"
              ? () => requestDelete(editor.index)
              : undefined
          }
        />
      ) : null}

      <AdminConfirmDialog
        open={deleteIndex !== null}
        title="Excluir horário?"
        description={
          deleteCandidate
            ? `“${deleteCandidate.dayLabel} (${deleteCandidate.startTime} às ${deleteCandidate.endTime})” deixará de aparecer no botão Confissões do site.`
            : "Este horário deixará de aparecer no site."
        }
        confirmLabel="Excluir"
        pending={saveMutation.isPending}
        error={deleteIndex !== null ? saveMutation.error : null}
        onClose={() => setDeleteIndex(null)}
        onConfirm={() => {
          void confirmDelete().catch(() => undefined);
        }}
      />
    </AdminPage>
  );
}

function ConfessionScheduleRow({
  item,
  canMoveUp,
  canMoveDown,
  onEdit,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onDelete,
}: {
  item: ConfessionScheduleItem;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}) {
  const titleId = useId();
  const label = item.dayLabel?.trim() || "Horário sem período";
  const duration = formatDurationShort(item.startTime, item.endTime);

  const actions: AdminMenuAction[] = [
    { label: `Editar ${label}`, icon: Pencil, onClick: onEdit },
    { label: `Duplicar ${label}`, icon: Copy, onClick: onDuplicate },
    ...(canMoveUp ? [{ label: `Mover ${label} para cima`, icon: ArrowUp, onClick: onMoveUp }] : []),
    ...(canMoveDown ? [{ label: `Mover ${label} para baixo`, icon: ArrowDown, onClick: onMoveDown }] : []),
    { label: `Excluir ${label}`, icon: Trash2, danger: true, onClick: onDelete },
  ];

  return (
    <article
      aria-labelledby={titleId}
      className={`${eventRowGeometry} group relative w-full bg-surface transition-colors hover:bg-selection/75 has-[:focus-visible]:bg-selection/55 motion-reduce:transition-none`}
    >
      <div className="flex min-w-0 flex-1 flex-row-reverse items-start justify-end gap-3 sm:gap-4">
        <div className="grid min-w-0 flex-1 gap-1">
          <h3 id={titleId} className="m-0 min-w-0 text-[15px] font-bold leading-5 text-ink">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Editar ${label}`}
              className="min-w-0 text-left font-bold text-ink [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus focus-visible:after:[outline-style:solid]"
            >
              {label}
            </button>
          </h3>
          <span className="text-[13px] leading-5 text-muted tabular-nums">
            Atendimento fixo{duration ? ` · ${duration}` : ""}
          </span>
        </div>

        <div className="flex w-[4.25rem] shrink-0 flex-col items-start sm:w-[4.75rem]">
          <div className="flex w-14 max-w-full flex-col items-center gap-1 text-center">
            <time className="text-[15px] font-extrabold leading-5 tabular-nums text-primary">
              {item.startTime}
            </time>
            {item.endTime ? (
              <time className="text-xs leading-4 text-muted tabular-nums">
                até {item.endTime}
              </time>
            ) : null}
          </div>
        </div>
      </div>

      <div className="relative z-10 -my-1.5 -mr-1.5 shrink-0 [&>button]:min-h-11 [&>button]:min-w-11 [&>button]:rounded-xl [&>button]:text-muted [&>button:hover]:bg-selection [&>button:hover]:text-ink">
        <AdminActionMenu quiet label={label} actions={actions} />
      </div>
    </article>
  );
}

function ConfessionScheduleFormDialog({
  editor,
  pending,
  error,
  onClose,
  onSubmit,
  onDelete,
}: {
  editor: ScheduleEditor;
  pending: boolean;
  error: boolean;
  onClose: () => void;
  onSubmit: (value: ScheduleFormValues) => Promise<void>;
  onDelete?: () => void;
}) {
  const initialItem = useMemo<ScheduleFormValues>(() => {
    const source = editor.kind === "edit" ? editor.item : editor.source;
    return {
      dayLabel: source?.dayLabel ?? "",
      startTime: source?.startTime || "15:00",
      endTime: source?.endTime || "17:00",
    };
  }, [editor]);

  const [values, setValues] = useState<ScheduleFormValues>(initialItem);
  const [submitted, setSubmitted] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dayInputRef = useRef<HTMLInputElement>(null);
  const previousStartRef = useRef(initialItem.startTime);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  const isDirty =
    values.dayLabel !== initialItem.dayLabel ||
    values.startTime !== initialItem.startTime ||
    values.endTime !== initialItem.endTime;

  const requestCloseRef = useRef<() => void>(() => undefined);
  requestCloseRef.current = () => {
    if (pendingRef.current) return;
    if (isDirty) setDiscardOpen(true);
    else onClose();
  };

  useEffect(() => {
    setValues(initialItem);
    previousStartRef.current = initialItem.startTime;
    setSubmitted(false);
  }, [initialItem]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const timer = window.setTimeout(() => {
      if (isMobile) closeButtonRef.current?.focus();
      else dayInputRef.current?.focus();
    }, 0);
    const onKeyDown = (event: KeyboardEvent) => {
      const topModal = Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"]')).at(-1);
      if (topModal !== panelRef.current) return;
      if (event.key === "Escape" && !pendingRef.current) {
        event.preventDefault();
        requestCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  const validation = validateConfessionSchedule([values])[0] ?? {};
  const visibleErrors = submitted
    ? validation
    : {
        endTime: values.startTime && values.endTime && values.endTime <= values.startTime ? validation.endTime : undefined,
      };
  const hasErrors = Boolean(Object.keys(validation).length);
  const isDuplicate = editor.kind === "create" && Boolean(editor.source);
  const unchangedEdit = editor.kind === "edit" && !isDirty;

  function handleStartChange(nextStart: string) {
    const previousStart = previousStartRef.current;
    previousStartRef.current = nextStart;
    setValues((current) => {
      let nextEndTime = current.endTime;
      const duration = minutesOf(current.endTime) - minutesOf(previousStart);
      if (current.endTime && previousStart && nextStart && duration > 0) {
        const nextEnd = minutesOf(nextStart) + duration;
        if (nextEnd < 24 * 60) nextEndTime = timeOf(nextEnd);
      }
      return { ...current, startTime: nextStart, endTime: nextEndTime };
    });
  }

  function applyDurationPreset(presetMinutes: number) {
    const startMinutes = minutesOf(values.startTime);
    if (Number.isNaN(startMinutes)) return;
    const nextEnd = startMinutes + presetMinutes;
    if (nextEnd < 24 * 60) {
      setValues((current) => ({ ...current, endTime: timeOf(nextEnd) }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (hasErrors) {
      requestAnimationFrame(() =>
        panelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    try {
      await onSubmit(values);
    } catch {
      /* Erro exibido no próprio modal com os dados preservados. */
    }
  }

  const currentDurationMinutes =
    values.startTime && values.endTime ? minutesOf(values.endTime) - minutesOf(values.startTime) : null;
  const durationLabel = formatDurationShort(values.startTime, values.endTime);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/35 backdrop-blur-[2px] md:items-center md:p-5"
      onMouseDown={(event) => event.target === event.currentTarget && requestCloseRef.current()}
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confession-form-title"
        aria-busy={pending}
        className="admin-theme flex h-dvh w-full flex-col overflow-hidden bg-surface pt-[env(safe-area-inset-top)] md:h-auto md:max-h-[92dvh] md:max-w-lg md:rounded-2xl md:border md:border-line md:pt-0 md:shadow-2xl"
      >
        <UnsavedChanges dirty={isDirty} />

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5 md:px-6 md:py-4">
          <div className="min-w-0">
            <h2 id="confession-form-title" className="m-0 font-display text-2xl font-medium leading-tight tracking-tight text-ink">
              {editor.kind === "edit"
                ? "Editar horário"
                : isDuplicate
                  ? "Duplicar horário"
                  : "Novo horário"}
            </h2>
            <p className="m-0 mt-0.5 text-sm text-muted tabular-nums">
              {values.dayLabel.trim() || "Atendimento de confissões"}
              {values.startTime && values.endTime ? ` · ${values.startTime} às ${values.endTime}` : ""}
            </p>
          </div>
          <IconButton
            ref={closeButtonRef}
            label="Fechar formulário"
            icon={X}
            onClick={() => requestCloseRef.current()}
            disabled={pending}
          />
        </header>

        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 md:px-6 md:py-6">
            <fieldset disabled={pending} className="m-0 grid min-w-0 content-start gap-5 border-0 p-0">
              <div className="grid gap-2.5">
                <label className={labelClassName}>
                  <span id="confession-day-label">Dias ou período</span>
                  <input
                    ref={dayInputRef}
                    value={values.dayLabel}
                    onChange={(event) => setValues((current) => ({ ...current, dayLabel: event.target.value }))}
                    aria-labelledby="confession-day-label"
                    aria-invalid={Boolean(visibleErrors.dayLabel)}
                    aria-describedby={visibleErrors.dayLabel ? "confession-day-error" : undefined}
                    placeholder="Ex.: Quarta a sexta"
                    className={fieldClassName}
                    autoComplete="off"
                  />
                  {visibleErrors.dayLabel ? (
                    <span id="confession-day-error" className={fieldErrorClassName}>
                      {visibleErrors.dayLabel}
                    </span>
                  ) : null}
                </label>

                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sugestões de período">
                  {periodPresets.map((preset) => {
                    const active = normalizeLabel(values.dayLabel) === normalizeLabel(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setValues((current) => ({ ...current, dayLabel: preset }))}
                        className={classNames(
                          "min-h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none",
                          active
                            ? "border-primary bg-selection text-primary"
                            : "border-line bg-surface text-muted hover:bg-selection/45 hover:text-ink",
                        )}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 border-t border-line/70 pt-5">
                <p className="m-0 text-sm font-semibold text-ink">Horário de atendimento</p>
                <div className="grid grid-cols-2 gap-3">
                  <label className={labelClassName}>
                    <span id="confession-start-label">Início</span>
                    <input
                      type="time"
                      value={values.startTime}
                      onChange={(event) => handleStartChange(event.target.value)}
                      aria-labelledby="confession-start-label"
                      aria-invalid={Boolean(visibleErrors.startTime)}
                      aria-describedby={visibleErrors.startTime ? "confession-start-error" : undefined}
                      className={`${fieldClassName} tabular-nums`}
                    />
                    {visibleErrors.startTime ? (
                      <span id="confession-start-error" className={fieldErrorClassName}>
                        {visibleErrors.startTime}
                      </span>
                    ) : null}
                  </label>
                  <label className={labelClassName}>
                    <span id="confession-end-label">Término</span>
                    <input
                      type="time"
                      value={values.endTime}
                      onChange={(event) => setValues((current) => ({ ...current, endTime: event.target.value }))}
                      aria-labelledby="confession-end-label"
                      aria-invalid={Boolean(visibleErrors.endTime)}
                      aria-describedby={visibleErrors.endTime ? "confession-end-error" : undefined}
                      className={`${fieldClassName} tabular-nums`}
                    />
                    {visibleErrors.endTime ? (
                      <span id="confession-end-error" className={fieldErrorClassName}>
                        {visibleErrors.endTime}
                      </span>
                    ) : null}
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <p className="m-0 text-xs font-medium text-muted tabular-nums" aria-live="polite">
                    {durationLabel ? `Duração: ${durationLabel}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Atalhos de duração">
                    {durationPresets.map((preset) => {
                      const active = currentDurationMinutes === preset.minutes;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyDurationPreset(preset.minutes)}
                          className={classNames(
                            "min-h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none",
                            active
                              ? "border-primary bg-selection text-primary"
                              : "border-line bg-surface text-muted hover:bg-selection/45 hover:text-ink",
                          )}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-line/80 bg-canvas px-3.5 py-2.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Como aparece no site
                </span>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-ink">
                    {values.dayLabel.trim() || "Ex.: Quarta a sexta"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-selection px-2.5 py-0.5 text-xs font-bold tabular-nums text-primary">
                    <Clock size={12} aria-hidden="true" />
                    {values.startTime || "--:--"} às {values.endTime || "--:--"}
                  </span>
                </div>
              </div>
            </fieldset>
          </div>

          {error ? (
            <AdminNotice className="mx-4 mb-3 md:mx-6">
              Não foi possível salvar. Suas alterações foram mantidas. Tente novamente.
            </AdminNotice>
          ) : null}

          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-line px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:px-6 md:pb-3">
            {onDelete ? (
              <button
                type="button"
                onClick={onDelete}
                disabled={pending}
                aria-label="Excluir horário"
                className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-60"
              >
                <Trash2 size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Excluir</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => requestCloseRef.current()}
              disabled={pending}
              className={`${buttonClasses.secondary.md} md:ml-auto`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending || unchangedEdit}
              className={`${buttonClasses.primary.md} flex-1 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted md:min-w-40 md:flex-none`}
            >
              {pending ? <LoaderCircle size={15} aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : null}
              {pending
                ? "Salvando..."
                : editor.kind === "edit"
                  ? "Salvar alterações"
                  : isDuplicate
                    ? "Criar cópia"
                    : "Adicionar horário"}
            </button>
          </footer>
        </form>
      </section>

      {discardOpen ? (
        <DiscardChangesDialog
          onStay={() => setDiscardOpen(false)}
          onLeave={() => {
            setDiscardOpen(false);
            onClose();
          }}
        />
      ) : null}
    </div>
  );
}

function normalizeLabel(value = "") {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}

function minutesOf(time?: string) {
  if (!time) return Number.NaN;
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function timeOf(totalMinutes: number) {
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

function formatDurationShort(start?: string | null, end?: string | null) {
  if (!start || !end) return "";
  const total = minutesOf(end) - minutesOf(start);
  if (!(total > 0)) return "";
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return hours && minutes ? `${hours}h${String(minutes).padStart(2, "0")}` : hours ? `${hours}h` : `${minutes} min`;
}
