import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  Church,
  ClipboardList,
  Flame,
  Heart,
  LoaderCircle,
  MapPin,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { type FormEvent, type MouseEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useParams } from "react-router-dom";
import type { PublicChurch } from "../../../../shared/api/churches";
import type { CalendarEvent, CreateEventRequest, EventType, RepeatOption } from "../../../../shared/api/events";
import { IconButton } from "../../../../shared/components/IconButton";
import { classNames } from "../../../../shared/lib/classNames";
import { buttonClasses } from "../../../../shared/styles/controls";
import { fieldClassName, fieldErrorClassName, labelClassName } from "../../../admin/AdminFormStyles";
import { AdminNotice } from "../../../admin/AdminNotice";
import { useCommercialStatus } from "../../../admin/dashboard/useCommercialStatus";
import { DiscardChangesDialog, UnsavedChanges } from "../../../admin/UnsavedChanges";

type Values = {
  title: string;
  description: string;
  location: string;
  locationChoice: string;
  date: string;
  startTime: string;
  endTime: string;
  type: EventType;
  repeat: RepeatOption;
  repeatUntil: string;
  repeatWeekdays: number[];
};

type FieldKey = "title" | "description" | "location" | "date" | "startTime" | "endTime" | "repeatUntil" | "repeatWeekdays";
type FieldErrors = Partial<Record<FieldKey, string>>;

export type EventEditor =
  | { kind: "create"; date: Date; source?: CalendarEvent }
  | { kind: "edit"; event: CalendarEvent };

/** Erro devolvido pela API (ApiError) já normalizado para o formulário. */
export type EventFormError = { message: string; fields?: Record<string, string[]> };

export type ChurchesStatus = "loading" | "error" | "ready";

const typeOptions = [
  { value: "missa" as EventType, label: "Missa", icon: Church, placeholder: "Ex.: Santa Missa" },
  { value: "adoracao" as EventType, label: "Adoração", icon: Heart, placeholder: "Ex.: Adoração ao Santíssimo" },
  { value: "novena" as EventType, label: "Novena", icon: Flame, placeholder: "Ex.: Novena de São José" },
  { value: "encontro" as EventType, label: "Encontro", icon: Users, placeholder: "Ex.: Terço dos Homens" },
  { value: "reuniao" as EventType, label: "Reunião", icon: ClipboardList, placeholder: "Ex.: Reunião pastoral" },
  { value: "movimento" as EventType, label: "Movimento", icon: Sparkles, placeholder: "Ex.: Grupo de Oração" },
  { value: "outro" as EventType, label: "Outro", icon: CalendarDays, placeholder: "Ex.: Evento da comunidade" },
] as const;

const durationPresets = [
  { label: "45 min", minutes: 45 },
  { label: "1h", minutes: 60 },
  { label: "1h30", minutes: 90 },
  { label: "Sem término", minutes: null },
] as const;

type RepeatEndMode = "never" | "1m" | "3m" | "year_end" | "custom";

function addMonthsIso(dateIso: string, months: number) {
  const date = new Date(`${dateIso}T12:00:00`);
  const targetDay = date.getDate();
  date.setMonth(date.getMonth() + months);
  if (date.getDate() !== targetDay) date.setDate(0);
  return dateValue(date);
}

function yearEndIso(dateIso: string) {
  return `${dateIso.slice(0, 4)}-12-31`;
}

function resolveRepeatEndPreset(mode: RepeatEndMode, startIso: string): string {
  if (mode === "never") return "";
  if (mode === "1m") return addMonthsIso(startIso, 1);
  if (mode === "3m") return addMonthsIso(startIso, 3);
  if (mode === "year_end") return yearEndIso(startIso);
  return "";
}

const weekdayOptions: Array<{ value: number; short: string; long: string; plural: string }> = [
  { value: 1, short: "Seg", long: "segunda-feira", plural: "segundas" },
  { value: 2, short: "Ter", long: "terça-feira", plural: "terças" },
  { value: 3, short: "Qua", long: "quarta-feira", plural: "quartas" },
  { value: 4, short: "Qui", long: "quinta-feira", plural: "quintas" },
  { value: 5, short: "Sex", long: "sexta-feira", plural: "sextas" },
  { value: 6, short: "Sáb", long: "sábado", plural: "sábados" },
  { value: 0, short: "Dom", long: "domingo", plural: "domingos" },
];

/** Campos da API mapeados para os campos do formulário. */
const serverFieldMap: Record<string, FieldKey> = {
  title: "title",
  start: "startTime",
  end: "endTime",
  location: "location",
  description: "description",
  repeatUntil: "repeatUntil",
};

function dateValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function timeValue(value?: string) {
  return value ? value.slice(11, 16) : "";
}
function weekdayOf(date: string) {
  return new Date(`${date}T12:00:00`).getDay();
}
function defaults(editor: EventEditor, churches: PublicChurch[]): Values {
  const event = editor.kind === "edit" ? editor.event : editor.source;
  const location = event?.location ?? "";
  const registeredLocation = churches.find(
    (church) => normalize(church.nome) === normalize(location),
  )?.nome;
  const date = editor.kind === "edit" ? editor.event.start.slice(0, 10) : dateValue(editor.date);
  const repeat = editor.kind === "edit" ? editor.event.repeat : "none";
  return {
    title: event?.title ?? "",
    description: event?.description ?? "",
    location,
    locationChoice: registeredLocation ?? (location ? "__other" : ""),
    date,
    startTime: timeValue(event?.start) || "18:00",
    endTime: event ? timeValue(event.end) : "19:00",
    type: event?.type ?? "missa",
    repeat,
    repeatUntil:
      editor.kind === "edit" ? (editor.event.repeatUntil?.slice(0, 10) ?? "") : "",
    repeatWeekdays:
      repeat === "weekly" && editor.kind === "edit" && editor.event.repeatWeekdays.length
        ? [...editor.event.repeatWeekdays]
        : [weekdayOf(date)],
  };
}

function areValuesEqual(a: Values, b: Values) {
  return (
    a.title === b.title &&
    a.description === b.description &&
    a.location === b.location &&
    a.locationChoice === b.locationChoice &&
    a.date === b.date &&
    a.startTime === b.startTime &&
    a.endTime === b.endTime &&
    a.type === b.type &&
    a.repeat === b.repeat &&
    a.repeatUntil === b.repeatUntil &&
    JSON.stringify([...a.repeatWeekdays].sort()) === JSON.stringify([...b.repeatWeekdays].sort())
  );
}

function validateStepOneFields(values: Values): FieldErrors {
  const next: FieldErrors = {};
  if (!values.title.trim()) next.title = "Informe o título do evento.";
  else if (values.title.trim().length < 3) next.title = "Use pelo menos 3 caracteres.";
  if (!values.date) next.date = "Informe a data.";
  if (!values.startTime) next.startTime = "Informe o início.";
  if (values.endTime && values.startTime && values.endTime <= values.startTime) {
    next.endTime = "Deve ser após o início.";
  }
  return next;
}

function validateStepTwoFields(values: Values, repeatEndMode: RepeatEndMode = "never"): FieldErrors {
  const next: FieldErrors = {};
  if (values.locationChoice === "__other" && !values.location.trim()) {
    next.location = "Informe o local.";
  }
  if (values.repeat === "weekly" && values.repeatWeekdays.length === 0) {
    next.repeatWeekdays = "Escolha pelo menos um dia.";
  }
  if (values.repeat !== "none") {
    if (repeatEndMode === "custom" && !values.repeatUntil) {
      next.repeatUntil = "Escolha a data de término.";
    } else if (values.repeatUntil && values.repeatUntil < values.date) {
      next.repeatUntil = "Escolha uma data igual ou posterior ao evento.";
    }
  }
  return next;
}

export function AdminEventFormDialog({
  editor,
  churches,
  churchesStatus = "ready",
  pending,
  error,
  onClose,
  onSubmit,
  onDelete,
}: {
  editor: EventEditor | null;
  churches: PublicChurch[];
  churchesStatus?: ChurchesStatus;
  pending: boolean;
  error?: EventFormError;
  onClose: () => void;
  onSubmit: (input: CreateEventRequest) => Promise<void>;
  onDelete: () => void;
}) {
  const { tenantSlug = "" } = useParams();
  const commercial = useCommercialStatus(tenantSlug);
  const eventsLimit = commercial.data?.limits.events;
  const requiresEndDate = eventsLimit !== null && eventsLimit !== undefined;
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const customLocationRef = useRef<HTMLInputElement>(null);
  const requestCloseRef = useRef<() => void>(() => undefined);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  const lastEditorRef = useRef<EventEditor | null>(null);
  const previousStartRef = useRef("");
  const typeGroupName = useId();

  const [initialValues, setInitialValues] = useState<Values>(() =>
    editor ? defaults(editor, churches) : defaults({ kind: "create", date: new Date() }, []),
  );
  const [values, setValues] = useState<Values>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [weekdaysTouched, setWeekdaysTouched] = useState(false);
  const [locationTouched, setLocationTouched] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [createStep, setCreateStep] = useState<"details" | "schedule">("details");
  const [repeatEndMode, setRepeatEndMode] = useState<RepeatEndMode>(() =>
    initialValues.repeatUntil ? "custom" : "never",
  );

  const isDirty = useMemo(() => !areValuesEqual(values, initialValues), [values, initialValues]);
  requestCloseRef.current = () => {
    if (pendingRef.current) return;
    if (isDirty) setDiscardOpen(true);
    else onClose();
  };

  useEffect(() => {
    if (!editor) {
      lastEditorRef.current = null;
      return;
    }
    const nextInitial = defaults(editor, churches);
    if (lastEditorRef.current !== editor) {
      lastEditorRef.current = editor;
      setInitialValues(nextInitial);
      setValues(nextInitial);
      setErrors({});
      setWeekdaysTouched(false);
      setLocationTouched(false);
      previousStartRef.current = nextInitial.startTime;
      setDetailsOpen(Boolean(nextInitial.description));
      setCreateStep("details");
      setRepeatEndMode(nextInitial.repeatUntil ? "custom" : "never");
    } else {
      setInitialValues(nextInitial);
      if (!locationTouched) {
        setValues((current) => ({ ...current, locationChoice: nextInitial.locationChoice }));
      }
    }
  }, [churches, editor, locationTouched]);

  useEffect(() => {
    if (!error?.fields || pending) return;
    if (error.fields.description?.length) setDetailsOpen(true);
    if (["title", "start", "end"].some((key) => error.fields?.[key]?.length)) setCreateStep("details");
    const mapped: FieldErrors = {};
    for (const [field, messages] of Object.entries(error.fields)) {
      const target = serverFieldMap[field];
      if (target && messages.length) mapped[target] = messages[0];
    }
    setErrors((current) => ({ ...current, ...mapped }));
    const frame = requestAnimationFrame(() =>
      contentRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [error, pending]);

  useEffect(() => {
    if (!editor) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const timer = window.setTimeout(() => {
      if (contentRef.current) contentRef.current.scrollTop = 0;
      if (isMobile) closeButtonRef.current?.focus();
      else panelRef.current?.querySelector<HTMLElement>("input")?.focus();
    }, 0);
    const listener = (event: KeyboardEvent) => {
      const topModal = Array.from(
        document.querySelectorAll<HTMLElement>('[aria-modal="true"]'),
      ).at(-1);
      if (topModal !== panelRef.current) return;
      if (event.key === "Escape" && !pendingRef.current) {
        event.preventDefault();
        requestCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => !element.closest("[hidden]"));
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
    document.addEventListener("keydown", listener);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", listener);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [editor]);

  if (!editor) return null;

  const isDuplicate = editor.kind === "create" && Boolean(editor.source);
  const isGuidedCreate = editor.kind === "create" && !editor.source;
  const isSeriesEdit = editor.kind === "edit" && editor.event.repeat !== "none";
  const unchangedEdit = editor.kind === "edit" && !isDirty;
  const showStepOne = !isGuidedCreate || createStep === "details";
  const showStepTwo = !isGuidedCreate || createStep === "schedule";

  function clearError(key: FieldKey) {
    setErrors((current) => {
      if (!current[key]) return current;
      const copy = { ...current };
      delete copy[key];
      return copy;
    });
  }

  function focusFirstInvalid() {
    requestAnimationFrame(() =>
      contentRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus(),
    );
  }

  function advanceStep() {
    const stepErrors = validateStepOneFields(values);
    if (Object.keys(stepErrors).length > 0) {
      setErrors((current) => ({ ...current, ...stepErrors }));
      focusFirstInvalid();
      return;
    }
    setCreateStep("schedule");
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }

  function handleContinueClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    advanceStep();
  }

  async function submitForm() {
    const allErrors = { ...validateStepOneFields(values), ...validateStepTwoFields(values, repeatEndMode) };
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      if (allErrors.title || allErrors.date || allErrors.startTime || allErrors.endTime) {
        setCreateStep("details");
      }
      focusFirstInvalid();
      return;
    }

    const selectedDate = new Date(`${values.date}T12:00:00`);
    const location =
      values.locationChoice === "__other"
        ? values.location.trim()
        : values.locationChoice.trim();
    await onSubmit({
      title: values.title.trim(),
      description: values.description.trim() || undefined,
      location: location || undefined,
      start: `${values.date}T${values.startTime}:00`,
      end: values.endTime ? `${values.date}T${values.endTime}:00` : undefined,
      type: values.type,
      repeat: values.repeat,
      repeatUntil:
        values.repeat !== "none" && values.repeatUntil
          ? values.repeatUntil
          : undefined,
      repeatWeekdays:
        values.repeat === "weekly" ? [...values.repeatWeekdays].sort() : undefined,
      repeatMonthDay:
        values.repeat === "monthly" ? selectedDate.getDate() : undefined,
    });
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (isGuidedCreate && createStep === "details") {
      advanceStep();
      return;
    }
    void submitForm();
  }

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
    clearError("startTime");
    clearError("endTime");
  }

  function handleDateChange(nextDate: string) {
    setValues((current) => {
      const nextWeekdays =
        !weekdaysTouched && nextDate && current.repeatWeekdays.length <= 1
          ? [weekdayOf(nextDate)]
          : current.repeatWeekdays;
      return { ...current, date: nextDate, repeatWeekdays: nextWeekdays };
    });
    clearError("date");
  }

  function applyDurationPreset(presetMinutes: number | null) {
    if (presetMinutes === null) {
      setValues((current) => ({ ...current, endTime: "" }));
      clearError("endTime");
      return;
    }
    const startMinutes = minutesOf(values.startTime);
    if (Number.isNaN(startMinutes)) return;
    const nextEnd = startMinutes + presetMinutes;
    if (nextEnd < 24 * 60) {
      setValues((current) => ({ ...current, endTime: timeOf(nextEnd) }));
      clearError("endTime");
    }
  }

  const fieldClass = fieldClassName;
  const labelClass = labelClassName;
  const repeat = values.repeat;
  const locationChoice = values.locationChoice;
  const currentTypeOption = typeOptions.find((option) => option.value === values.type) ?? typeOptions[0];
  const CurrentTypeIcon = currentTypeOption.icon;
  const currentDurationMinutes =
    values.startTime && values.endTime ? minutesOf(values.endTime) - minutesOf(values.startTime) : null;
  const durationLabel = formatDuration(values.startTime, values.endTime);
  const recurrenceSummary = describeRecurrence(values, currentTypeOption.label);
  const generalError = error
    ? hasMappedFieldErrors(error)
      ? "Revise os campos indicados e tente novamente."
      : error.message || "Não foi possível salvar. Tente novamente."
    : undefined;

  const locationOptions: Array<{ value: string; label: string }> = [
    { value: "", label: "Local a definir" },
    ...churches.map((c) => ({ value: c.nome, label: c.nome })),
    { value: "__other", label: "Outro local..." },
  ];
  const selectedLocationOption = locationOptions.find((o) => o.value === locationChoice);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/35 backdrop-blur-[2px] md:items-center md:p-5"
      onMouseDown={(event) => event.target === event.currentTarget && requestCloseRef.current()}
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        aria-busy={pending}
        className="admin-theme flex h-dvh w-full flex-col overflow-hidden bg-surface pt-[env(safe-area-inset-top)] md:h-auto md:max-h-[92dvh] md:max-w-xl md:rounded-2xl md:border md:border-line md:pt-0 md:shadow-2xl"
      >
        <UnsavedChanges dirty={isDirty} />

        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5 md:px-6 md:py-4">
          <div className="min-w-0">
            <h2 id="event-form-title" className="m-0 font-display text-2xl font-medium leading-tight tracking-tight text-ink">
              {editor.kind === "edit"
                ? "Editar evento"
                : isDuplicate
                  ? "Duplicar evento"
                  : "Novo evento"}
            </h2>
            {!(isGuidedCreate && createStep === "schedule") ? (
              <p className="m-0 mt-0.5 text-sm text-muted tabular-nums">
                {formatDateLabel(values.date)}
                {values.startTime
                  ? ` · ${values.startTime}${values.endTime && values.endTime > values.startTime ? ` às ${values.endTime}` : ""}`
                  : ""}
              </p>
            ) : null}
          </div>
          <IconButton
            ref={closeButtonRef}
            label="Fechar formulário"
            icon={X}
            onClick={() => requestCloseRef.current()}
            disabled={pending}
          />
        </header>

        <form onSubmit={handleFormSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div ref={contentRef} className="min-h-0 flex-1 scroll-pb-24 overflow-y-auto overscroll-contain px-4 py-5 md:px-6 md:py-6">
            <fieldset disabled={pending} className="m-0 grid min-w-0 content-start gap-5 border-0 p-0">
              {isGuidedCreate ? (
                <ol aria-label="Etapas do cadastro" className="m-0 flex list-none items-center gap-2 p-0 sm:gap-4">
                  {[
                    { id: "details", label: "Identificação e horário" },
                    { id: "schedule", label: "Local e repetição" },
                  ].map(({ id, label }, index) => {
                    const complete = id === "details" && createStep === "schedule";
                    return (
                      <li
                        key={id}
                        aria-current={createStep === id ? "step" : undefined}
                        className={`flex min-w-0 items-center gap-2 text-sm font-semibold sm:gap-2.5 ${complete || createStep === id ? "text-primary" : "text-muted"} ${index === 0 ? "flex-1 after:h-px after:flex-1 after:content-['']" : ""} ${complete ? "after:bg-primary/50" : "after:bg-line"}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`grid size-7 shrink-0 place-items-center rounded-full text-xs tabular-nums ${createStep === id ? "bg-primary text-white" : "bg-selection text-primary"}`}
                        >
                          {complete ? <Check size={15} /> : index + 1}
                        </span>
                        <span className="truncate">{label}</span>
                        {complete ? <span className="sr-only">Concluída</span> : null}
                      </li>
                    );
                  })}
                </ol>
              ) : null}

              <div hidden={!showStepOne} className="church-registration-step grid gap-5">
                <section className="grid gap-4">
                  <h3 className="sr-only">Informações principais</h3>
                  <label className={labelClass}>
                    <span id="event-title-label">Título</span>
                    <input
                      value={values.title}
                      onChange={(event) => {
                        setValues((current) => ({ ...current, title: event.target.value }));
                        clearError("title");
                      }}
                      aria-labelledby="event-title-label"
                      aria-invalid={Boolean(errors.title)}
                      aria-describedby={errors.title ? "event-title-error" : undefined}
                      className={fieldClass}
                      placeholder={currentTypeOption.placeholder}
                      autoComplete="off"
                    />
                    {errors.title ? <FieldError id="event-title-error">{errors.title}</FieldError> : null}
                  </label>

                  <fieldset className="m-0 min-w-0 border-0 p-0">
                    <legend className="mb-2 p-0 text-sm font-semibold text-ink">Categoria</legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {typeOptions.map(({ value, label, icon: Icon }) => {
                        const selected = values.type === value;
                        return (
                          <label key={value} className="relative min-w-0 cursor-pointer">
                            <input
                              type="radio"
                              name={typeGroupName}
                              value={value}
                              checked={selected}
                              onChange={() => setValues((current) => ({ ...current, type: value }))}
                              className="peer sr-only"
                            />
                            <span className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-selection/45 peer-checked:border-primary peer-checked:bg-selection peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus motion-reduce:transition-none">
                              <Icon size={16} aria-hidden="true" className="shrink-0 text-primary" />
                              <span className="truncate">{label}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </section>

                <section className="grid gap-3 border-t border-line/70 pt-5">
                  <h3 className="m-0 text-sm font-semibold text-ink">Data e horário</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.25fr_1fr_1fr]">
                    <label className={`${labelClass} col-span-2 sm:col-span-1`}>
                      <span id="event-date-label">Data</span>
                      <input
                        type="date"
                        value={values.date}
                        onChange={(event) => handleDateChange(event.target.value)}
                        aria-labelledby="event-date-label"
                        aria-invalid={Boolean(errors.date)}
                        aria-describedby={errors.date ? "event-date-error" : undefined}
                        className={`${fieldClass} tabular-nums`}
                      />
                      {errors.date ? <FieldError id="event-date-error">{errors.date}</FieldError> : null}
                    </label>
                    <label className={labelClass}>
                      <span id="event-start-label">Início</span>
                      <input
                        type="time"
                        value={values.startTime}
                        onChange={(event) => handleStartChange(event.target.value)}
                        aria-labelledby="event-start-label"
                        aria-invalid={Boolean(errors.startTime)}
                        aria-describedby={errors.startTime ? "event-start-error" : undefined}
                        className={`${fieldClass} tabular-nums`}
                      />
                      {errors.startTime ? <FieldError id="event-start-error">{errors.startTime}</FieldError> : null}
                    </label>
                    <label className={labelClass}>
                      <span id="event-end-label">
                        Término <span className="font-normal text-muted">(opcional)</span>
                      </span>
                      <input
                        type="time"
                        value={values.endTime}
                        onChange={(event) => {
                          setValues((current) => ({ ...current, endTime: event.target.value }));
                          clearError("endTime");
                        }}
                        aria-labelledby="event-end-label"
                        aria-invalid={Boolean(errors.endTime)}
                        aria-describedby={errors.endTime ? "event-end-error" : "event-duration"}
                        className={`${fieldClass} tabular-nums`}
                      />
                      {errors.endTime ? <FieldError id="event-end-error">{errors.endTime}</FieldError> : null}
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <p id="event-duration" className="m-0 text-xs font-medium text-muted tabular-nums" aria-live="polite">
                      {durationLabel}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Atalhos de duração">
                      {durationPresets.map((preset) => {
                        const active =
                          preset.minutes === null
                            ? !values.endTime
                            : currentDurationMinutes === preset.minutes;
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
                </section>
              </div>

              <div hidden={!showStepTwo} className={classNames("church-registration-step grid gap-5", !isGuidedCreate && "border-t border-line/70 pt-5")}>
                {isGuidedCreate && createStep === "schedule" ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-line/80 bg-canvas px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-selection text-primary">
                        <CurrentTypeIcon size={17} />
                      </span>
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-semibold text-ink">{values.title?.trim() || "Novo evento"}</p>
                        <p className="m-0 mt-0.5 text-xs text-muted tabular-nums">
                          {currentTypeOption.label} · {formatShortDate(values.date)} · {values.startTime}
                          {values.endTime ? ` às ${values.endTime}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCreateStep("details")}
                      className="min-h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"
                    >
                      Alterar
                    </button>
                  </div>
                ) : null}

                <section className="grid gap-3">
                  <div>
                    <p className={`${labelClass} mb-1.5`}>Igreja ou espaço</p>
                    <SelectSheet
                      label="Igreja ou espaço"
                      eyebrow="Escolha uma igreja cadastrada ou outro espaço"
                      options={locationOptions}
                      value={locationChoice}
                      onChange={(value) => {
                        setLocationTouched(true);
                        setValues((current) => ({ ...current, locationChoice: value }));
                        clearError("location");
                        if (value === "__other") {
                          window.setTimeout(() => customLocationRef.current?.focus(), 0);
                        }
                      }}
                      placeholder="Local a definir"
                      displayValue={selectedLocationOption?.label}
                      status={churchesStatus}
                      disabled={pending}
                    />
                    {churchesStatus === "error" ? (
                      <p className="m-0 mt-1.5 text-sm text-muted">
                        Não foi possível carregar as igrejas cadastradas. Use “Outro local...” para informar o nome.
                      </p>
                    ) : null}
                  </div>

                  {locationChoice === "__other" ? (
                    <label className={labelClass}>
                      <span id="event-location-label">Nome do local</span>
                      <input
                        ref={customLocationRef}
                        value={values.location}
                        onChange={(event) => {
                          setValues((current) => ({ ...current, location: event.target.value }));
                          clearError("location");
                        }}
                        aria-labelledby="event-location-label"
                        aria-invalid={Boolean(errors.location)}
                        aria-describedby={errors.location ? "event-location-error" : undefined}
                        className={fieldClass}
                        placeholder="Ex.: Salão paroquial, Praça da Matriz"
                      />
                      {errors.location ? (
                        <FieldError id="event-location-error">{errors.location}</FieldError>
                      ) : null}
                    </label>
                  ) : null}
                </section>

                <section className="grid gap-3 border-t border-line/70 pt-5">
                  <p className="m-0 text-sm font-semibold text-ink">Frequência</p>
                  <div
                    className="grid grid-cols-3 gap-2"
                    role="radiogroup"
                    aria-label="Repetição do evento"
                  >
                    {(
                      [
                        ["none", "Não repetir"],
                        ["weekly", "Semanal"],
                        ["monthly", "Mensal"],
                      ] as const
                    ).map(([value, label]) => (
                      <label
                        key={value}
                        className={classNames(
                          "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-2 py-2 text-center text-sm font-semibold transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus motion-reduce:transition-none",
                          repeat === value
                            ? "border-primary bg-selection text-primary"
                            : "border-line bg-surface text-ink hover:bg-selection/45",
                        )}
                      >
                        <input
                          type="radio"
                          name="event-repeat"
                          value={value}
                          checked={repeat === value}
                          onChange={() =>
                            setValues((current) => {
                              if (value === "none") return { ...current, repeat: value };
                              if (requiresEndDate && (!current.repeatUntil || repeatEndMode === "never")) {
                                setRepeatEndMode("3m");
                                return {
                                  ...current,
                                  repeat: value,
                                  repeatUntil: resolveRepeatEndPreset("3m", current.date),
                                };
                              }
                              return { ...current, repeat: value };
                            })
                          }
                          className="sr-only"
                        />
                        {label}
                      </label>
                    ))}
                  </div>

                  {repeat === "weekly" ? (
                    <fieldset
                      className="m-0 min-w-0 border-0 p-0"
                      aria-describedby={errors.repeatWeekdays ? "event-weekdays-error" : undefined}
                    >
                      <legend className={`${labelClass} mb-2`}>Dias da semana</legend>
                      <div className="grid grid-cols-7 gap-1.5">
                        {weekdayOptions.map((day) => {
                          const checked = values.repeatWeekdays.includes(day.value);
                          return (
                            <label
                              key={day.value}
                              className={classNames(
                                "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus motion-reduce:transition-none",
                                checked
                                  ? "border-primary bg-selection text-primary"
                                  : "border-line bg-surface text-ink hover:bg-selection/45",
                              )}
                            >
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={checked}
                                aria-invalid={Boolean(errors.repeatWeekdays) || undefined}
                                aria-label={day.long}
                                onChange={(event) => {
                                  setWeekdaysTouched(true);
                                  setValues((current) => ({
                                    ...current,
                                    repeatWeekdays: event.target.checked
                                      ? [...current.repeatWeekdays, day.value]
                                      : current.repeatWeekdays.filter((item) => item !== day.value),
                                  }));
                                  clearError("repeatWeekdays");
                                }}
                              />
                              <span aria-hidden="true">{day.short}</span>
                            </label>
                          );
                        })}
                      </div>
                      {errors.repeatWeekdays ? (
                        <FieldError id="event-weekdays-error">{errors.repeatWeekdays}</FieldError>
                      ) : null}
                    </fieldset>
                  ) : null}

                  {repeat !== "none" ? (
                    <div className="grid gap-2.5">
                      <p className="m-0 text-sm font-semibold text-ink">Quando termina?</p>
                      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Término da repetição">
                        {(
                          [
                            ...(!requiresEndDate ? ([["never", "Sem data de fim"]] as const) : []),
                            ["1m", "1 mês"],
                            ["3m", "3 meses"],
                            ["year_end", "Fim do ano"],
                            ["custom", "Escolher data"],
                          ] as const
                        ).map(([mode, label]) => {
                          const active = repeatEndMode === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                setRepeatEndMode(mode);
                                clearError("repeatUntil");
                                if (mode !== "custom") {
                                  setValues((current) => ({
                                    ...current,
                                    repeatUntil: resolveRepeatEndPreset(mode, current.date),
                                  }));
                                }
                              }}
                              className={classNames(
                                "min-h-10 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none",
                                active
                                  ? "border-primary bg-selection text-primary"
                                  : "border-line bg-surface text-ink hover:bg-selection/45",
                              )}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      {requiresEndDate ? (
                        <p className="m-0 text-xs text-muted">
                          No plano Gratuito, repita por até 1 ano.
                        </p>
                      ) : null}

                      {repeatEndMode === "custom" ? (
                        <label className={labelClass}>
                          <span id="event-repeat-label">Repetir até</span>
                          <input
                            type="date"
                            min={values.date}
                            value={values.repeatUntil}
                            onChange={(event) => {
                              setValues((current) => ({ ...current, repeatUntil: event.target.value }));
                              clearError("repeatUntil");
                            }}
                            aria-labelledby="event-repeat-label"
                            aria-invalid={Boolean(errors.repeatUntil)}
                            aria-describedby={errors.repeatUntil ? "event-repeat-error" : undefined}
                            className={`${fieldClass} tabular-nums`}
                          />
                          {errors.repeatUntil ? (
                            <FieldError id="event-repeat-error">{errors.repeatUntil}</FieldError>
                          ) : null}
                        </label>
                      ) : null}
                    </div>
                  ) : null}

                  {recurrenceSummary ? (
                    <p
                      className="m-0 rounded-xl border border-primary/20 bg-selection/45 px-3.5 py-2.5 text-sm leading-5 text-ink"
                      aria-live="polite"
                      data-testid="recurrence-summary"
                    >
                      {recurrenceSummary}
                    </p>
                  ) : null}
                </section>

                <div className="border-t border-line/70 pt-2">
                  <button
                    type="button"
                    onClick={() => setDetailsOpen((open) => !open)}
                    aria-expanded={detailsOpen}
                    aria-controls="event-description-panel"
                    className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg py-2 text-left text-sm font-semibold text-ink hover:text-primary focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <span>
                      {detailsOpen ? "Observações e descrição" : "Adicionar observações"}{" "}
                      <span className="font-normal text-muted">(opcional)</span>
                    </span>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className={`shrink-0 text-muted transition-transform motion-reduce:transition-none ${detailsOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {detailsOpen ? (
                    <div id="event-description-panel" className="pt-1">
                      <textarea
                        value={values.description}
                        onChange={(event) => {
                          setValues((current) => ({ ...current, description: event.target.value }));
                          clearError("description");
                        }}
                        aria-label="Descrição do evento"
                        aria-invalid={Boolean(errors.description)}
                        aria-describedby={errors.description ? "event-description-error" : undefined}
                        rows={3}
                        className={`${fieldClass} mt-0 resize-y`}
                        placeholder="Orientações, intenções ou informações úteis para a comunidade"
                      />
                      {errors.description ? <FieldError id="event-description-error">{errors.description}</FieldError> : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </fieldset>
          </div>

          {generalError ? <AdminNotice className="mx-4 mb-3 md:mx-6">{generalError}</AdminNotice> : null}

          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-line px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:px-6 md:pb-3">
            {isSeriesEdit ? (
              <p id="event-series-scope" className="m-0 flex basis-full gap-2 rounded-xl bg-accent px-3 py-2 text-sm text-accent-ink">
                <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span>
                  Ao salvar, toda a série muda. Ocorrências anteriores a {formatShortDate(values.date)} deixam de aparecer na agenda.
                </span>
              </p>
            ) : null}
            {editor.kind === "edit" ? (
              <button
                type="button"
                onClick={onDelete}
                disabled={pending}
                aria-label={isSeriesEdit ? "Excluir série" : "Excluir evento"}
                className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-60"
              >
                <Trash2 size={16} aria-hidden="true" />
                <span className="hidden sm:inline">{isSeriesEdit ? "Excluir série" : "Excluir"}</span>
              </button>
            ) : null}
            {unchangedEdit ? (
              <p className="m-0 hidden text-sm text-muted md:block">Nenhuma alteração para salvar</p>
            ) : null}
            {isGuidedCreate && createStep === "schedule" ? (
              <button
                key="step-back"
                type="button"
                onClick={() => setCreateStep("details")}
                disabled={pending}
                className={buttonClasses.ghost.md}
              >
                Voltar
              </button>
            ) : null}
            {!(isGuidedCreate && createStep === "schedule") ? (
              <button
                key="step-cancel"
                type="button"
                onClick={() => requestCloseRef.current()}
                disabled={pending}
                className={`${buttonClasses.secondary.md} md:ml-auto`}
              >
                Cancelar
              </button>
            ) : null}
            {isGuidedCreate && createStep === "details" ? (
              <button
                key="step-continue"
                type="button"
                onClick={handleContinueClick}
                disabled={pending}
                className={`${buttonClasses.primary.md} flex-1 md:min-w-40 md:flex-none`}
              >
                Continuar
              </button>
            ) : (
              <button
                key="step-submit"
                type="submit"
                disabled={pending || unchangedEdit}
                aria-describedby={isSeriesEdit ? "event-series-scope" : undefined}
                className={`${buttonClasses.primary.md} flex-1 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted md:min-w-40 md:flex-none`}
              >
                {pending ? <LoaderCircle size={15} aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : null}
                {pending
                  ? "Salvando..."
                  : editor.kind === "edit"
                    ? isSeriesEdit ? "Salvar série" : "Salvar alterações"
                    : isDuplicate
                      ? "Criar cópia"
                      : "Criar evento"}
              </button>
            )}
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

// ---------------------------------------------------------------------------
// SelectSheet — seletor de igrejas e espaços em diálogo / bottom-sheet
// ---------------------------------------------------------------------------

type SelectOption = { value: string; label: string };

function SelectSheet({
  label,
  eyebrow,
  options,
  value,
  onChange,
  placeholder,
  displayValue,
  status = "ready",
  disabled = false,
}: {
  label: string;
  eyebrow: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  displayValue?: string;
  status?: ChurchesStatus;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const closeSheetButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => closeSheetButtonRef.current?.focus(), 0);
    const onKey = (event: KeyboardEvent) => {
      const topModal = Array.from(
        document.querySelectorAll<HTMLElement>('[aria-modal="true"]'),
      ).at(-1);
      if (topModal !== sheetRef.current) return;
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        sheetRef.current?.querySelectorAll<HTMLButtonElement>("button:not([disabled])") ?? [],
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
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open]);

  const isEmpty = !value;
  const isOther = value === "__other";
  const shown = displayValue ?? placeholder ?? "Selecionar";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-label={`${label}: ${shown}`}
        className={`${fieldClassName} mt-0 flex items-center justify-between gap-3 text-left`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <MapPin size={16} aria-hidden="true" className={isEmpty ? "shrink-0 text-muted" : "shrink-0 text-primary"} />
          <span
            className={classNames(
              "truncate text-left text-sm",
              isEmpty ? "text-muted" : isOther ? "font-medium text-ink" : "font-semibold text-ink",
            )}
          >
            {shown}
          </span>
        </span>
        <ChevronDown size={16} aria-hidden="true" className="flex-none text-muted" />
      </button>

      {open ? createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-ink/35 backdrop-blur-[2px] md:items-center md:p-5"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <section
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="max-h-[72dvh] w-full overflow-y-auto rounded-t-2xl bg-surface pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 shadow-2xl md:max-w-md md:rounded-2xl md:border md:border-line md:pb-3"
          >
            <div aria-hidden="true" className="mb-2 flex justify-center md:hidden">
              <span className="h-1 w-10 rounded-full bg-line" />
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-line px-4 pb-3">
              <div>
                <h2 className="m-0 font-display text-lg font-medium text-ink">{label}</h2>
                <p className="m-0 mt-0.5 text-xs text-muted">{eyebrow}</p>
              </div>
              <button
                ref={closeSheetButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="grid size-11 flex-none place-items-center rounded-xl text-muted hover:bg-selection hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
              >
                <X size={18} />
              </button>
            </div>

            {status === "loading" ? (
              <p className="m-0 flex items-center gap-2 px-5 pt-3 text-sm text-muted" role="status">
                <LoaderCircle size={14} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                Carregando igrejas cadastradas…
              </p>
            ) : status === "error" ? (
              <p className="m-0 px-5 pt-3 text-sm text-muted" role="status">
                Igrejas cadastradas indisponíveis no momento.
              </p>
            ) : null}

            <ul role="listbox" aria-label={label} className="m-0 grid list-none gap-0.5 px-2 py-2">
              {options.map((opt) => {
                const selected = opt.value === value;
                const OptionIcon = opt.value && opt.value !== "__other" ? Church : MapPin;
                return (
                  <li key={opt.value} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={classNames(
                        "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 text-sm transition-colors hover:bg-selection/55 focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none",
                        selected
                          ? "bg-selection font-bold text-primary"
                          : opt.value === "__other" || !opt.value
                            ? "font-medium text-muted"
                            : "font-semibold text-ink",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <OptionIcon
                          size={16}
                          aria-hidden="true"
                          className={selected ? "shrink-0 text-primary" : "shrink-0 text-muted"}
                        />
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {selected ? <Check size={16} aria-hidden="true" className="flex-none text-primary" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>,
        document.body,
      ) : null}
    </>
  );
}

function FieldError({ children, id }: { children: React.ReactNode; id?: string }) {
  return <span id={id} className={fieldErrorClassName}>{children}</span>;
}

function hasMappedFieldErrors(error: EventFormError) {
  return Object.entries(error.fields ?? {}).some(([field, messages]) => serverFieldMap[field] && messages.length);
}

function normalize(value = "") {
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

function formatDuration(start?: string, end?: string) {
  if (!start) return "";
  if (!end) return "Sem horário de término definido.";
  const total = minutesOf(end) - minutesOf(start);
  if (!(total > 0)) return "";
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const label = hours && minutes ? `${hours}h${String(minutes).padStart(2, "0")}` : hours ? `${hours}h` : `${minutes} min`;
  return `Duração: ${label}`;
}

function describeRecurrence(
  values: Pick<Values, "repeat" | "date" | "startTime" | "repeatUntil" | "repeatWeekdays">,
  categoryLabel = "Evento",
) {
  if (values.repeat === "none" || !values.date) return "";
  const until = values.repeatUntil && values.repeatUntil >= values.date ? values.repeatUntil : "";
  const time = values.startTime ? ` às ${values.startTime}` : "";
  const day = new Date(`${values.date}T12:00:00`).getDate();
  let schedule: string;
  if (values.repeat === "weekly") {
    const selected = weekdayOptions.filter((option) => values.repeatWeekdays?.includes(option.value));
    if (!selected.length) return "";
    const list = new Intl.ListFormat("pt-BR", { type: "conjunction" }).format(selected.map((option) => option.plural));
    const isMasculine = selected[0].value === 0 || selected[0].value === 6;
    const preposition = isMasculine ? "aos" : "às";
    schedule = selected.length === 7 ? `todos os dias${time}` : `${preposition} ${list}${time}`;
  } else {
    schedule = `todo dia ${day} de cada mês${time}`;
  }
  if (!until) return `Repete ${schedule} · sem data de fim.`;
  const count = countOccurrences(values.repeat, values.date, until, values.repeatWeekdays ?? []);
  const noun = categoryLabel.toLocaleLowerCase("pt-BR");
  const countLabel = count === 1 ? `1 ${noun}` : `${count} ocorrências`;
  const shortMonthsHint = values.repeat === "monthly" && day > 28 ? " Meses sem esse dia ficam sem o evento." : "";
  return `${countLabel} · ${schedule} até ${formatShortDate(until)}.${shortMonthsHint}`;
}

function countOccurrences(repeat: RepeatOption, start: string, until: string, weekdays: number[]) {
  const cursor = new Date(`${start}T12:00:00`);
  const last = new Date(`${until}T12:00:00`);
  const day = cursor.getDate();
  let count = 0;
  for (let guard = 0; cursor <= last && guard < 3700; guard += 1) {
    if (repeat === "weekly" ? weekdays.includes(cursor.getDay()) : cursor.getDate() === day) count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

function formatShortDate(value?: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("pt-BR").format(new Date(`${value}T12:00:00`));
}

function formatDateLabel(value?: string) {
  if (!value) return "Agenda paroquial";
  const date = new Date(`${value}T12:00:00`);
  const formatted = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
    .format(date)
    .replace(".", "");
  return formatted.charAt(0).toLocaleUpperCase("pt-BR") + formatted.slice(1);
}
