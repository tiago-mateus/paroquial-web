import {
  AlignLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  CircleDot,
  Copy,
  ListChecks,
  Mail,
  Phone,
  Plus,
  Square,
  SquareCheck,
  Trash2,
  Type,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { buttonClasses, fieldClasses } from "../../shared/styles/controls";
import { AdminSwitch } from "../admin/AdminSwitch";
import { isChoiceField, newFieldId, type FieldIssue } from "./formDraft";
import { FORM_FIELD_LABELS, type FormField, type FormFieldType } from "./forms";

const MAX_FIELDS = 40;
const MAX_OPTIONS = 30;

const TYPE_ICONS: Record<FormFieldType, LucideIcon> = {
  short_text: Type,
  long_text: AlignLeft,
  email: Mail,
  phone: Phone,
  single_choice: CircleDot,
  multiple_choice: ListChecks,
  boolean: SquareCheck,
};

const iconButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-selection hover:text-primary disabled:pointer-events-none disabled:opacity-30";

type Props = {
  fields: FormField[];
  onChange: (fields: FormField[]) => void;
  activeId: string | null;
  onActivate: (id: string | null) => void;
  issue: FieldIssue | null;
};

export function FormQuestionsEditor({ fields, onChange, activeId, onActivate, issue }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);

  useEffect(() => {
    if (!focusKey) return;
    const target = listRef.current?.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(focusKey)}"]`);
    if (!target) return;
    target.focus();
    target.scrollIntoView({ block: "nearest" });
    setFocusKey(null);
  }, [focusKey, fields, activeId]);

  useEffect(() => {
    if (issue) setFocusKey(`${issue.id}:label`);
  }, [issue]);

  const patch = (id: string, change: Partial<FormField>) =>
    onChange(fields.map(field => (field.id === id ? { ...field, ...change } : field)));

  const insertAfter = (index: number, field: FormField) => {
    const next = [...fields];
    next.splice(index + 1, 0, field);
    onChange(next);
    onActivate(field.id);
    setFocusKey(`${field.id}:label`);
  };

  const addQuestion = () => {
    const activeIndex = fields.findIndex(field => field.id === activeId);
    insertAfter(activeIndex === -1 ? fields.length - 1 : activeIndex, {
      id: newFieldId(),
      type: "short_text",
      label: "",
      required: false,
    });
  };

  const move = (index: number, to: number) => {
    const next = [...fields];
    const [item] = next.splice(index, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const remove = (index: number) => {
    const next = fields.filter((_, i) => i !== index);
    onChange(next);
    const neighbor = next[Math.max(0, index - 1)];
    onActivate(neighbor?.id ?? null);
  };

  return (
    <section className="grid gap-3" aria-labelledby="form-questions-title">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="form-questions-title" className="m-0 text-sm font-semibold text-ink">
          Perguntas <span className="font-normal text-muted">({fields.length})</span>
        </h3>
        {fields.length > 1 ? <span className="text-xs text-muted">Toque numa pergunta para editar</span> : null}
      </div>

      <div ref={listRef} className="grid gap-2.5">
        {fields.map((field, index) =>
          field.id === activeId ? (
            <ActiveQuestion
              key={field.id}
              field={field}
              index={index}
              total={fields.length}
              error={issue?.id === field.id ? issue.message : undefined}
              onPatch={change => patch(field.id, change)}
              onFocusKey={setFocusKey}
              onMove={to => move(index, to)}
              onDuplicate={() =>
                insertAfter(index, { ...field, id: newFieldId(), options: field.options ? [...field.options] : undefined })
              }
              onRemove={() => remove(index)}
              onDone={() => onActivate(null)}
            />
          ) : (
            <CollapsedQuestion
              key={field.id}
              field={field}
              index={index}
              error={issue?.id === field.id ? issue.message : undefined}
              onOpen={() => {
                onActivate(field.id);
                setFocusKey(`${field.id}:label`);
              }}
            />
          ),
        )}
      </div>

      <button
        type="button"
        className={`${buttonClasses.secondary.md} w-full border-dashed`}
        disabled={fields.length >= MAX_FIELDS}
        onClick={addQuestion}
      >
        <Plus size={16} aria-hidden="true" /> Adicionar pergunta
      </button>
    </section>
  );
}

function CollapsedQuestion({ field, index, error, onOpen }: { field: FormField; index: number; error?: string; onOpen: () => void }) {
  const Icon = TYPE_ICONS[field.type];
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Editar pergunta ${index + 1}: ${field.label || "sem título"}`}
      className={`grid min-h-16 w-full grid-cols-[auto_1fr] items-center gap-3 rounded-xl border bg-surface px-3 py-2.5 text-left transition-colors hover:border-muted motion-reduce:transition-none ${
        error ? "border-danger" : "border-line"
      }`}
    >
      <span className="inline-flex size-9 items-center justify-center rounded-lg bg-selection text-primary" aria-hidden="true">
        <Icon size={17} />
      </span>
      <span className="grid min-w-0 gap-0.5">
        <span className={`truncate text-[15px] font-semibold ${field.label ? "text-ink" : "text-muted italic"}`}>
          {field.label || "Pergunta sem título"}
          {field.required ? <span className="text-danger" aria-hidden="true"> *</span> : null}
        </span>
        <span className="truncate text-xs text-muted">
          {FORM_FIELD_LABELS[field.type]}
          {isChoiceField(field) ? ` · ${(field.options ?? []).filter(Boolean).length} opções` : ""}
          {field.required ? " · Obrigatória" : ""}
        </span>
        {error ? <span className="text-xs font-semibold text-danger">{error}</span> : null}
      </span>
    </button>
  );
}

type ActiveProps = {
  field: FormField;
  index: number;
  total: number;
  error?: string;
  onPatch: (change: Partial<FormField>) => void;
  onFocusKey: (key: string) => void;
  onMove: (to: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onDone: () => void;
};

function ActiveQuestion({ field, index, total, error, onPatch, onFocusKey, onMove, onDuplicate, onRemove, onDone }: ActiveProps) {
  const [showDescription, setShowDescription] = useState(Boolean(field.description));
  const errorId = `${field.id}-error`;

  return (
    <div className="grid gap-3 rounded-xl border border-primary/50 bg-surface p-4 shadow-sm ring-1 ring-primary/15">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-selection px-2.5 py-0.5 text-xs font-semibold text-primary">Pergunta {index + 1} de {total}</span>
        <div className="flex items-center gap-0.5">
          <button type="button" className={iconButton} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label="Mover pergunta para cima">
            <ChevronUp size={18} aria-hidden="true" />
          </button>
          <button type="button" className={iconButton} disabled={index === total - 1} onClick={() => onMove(index + 1)} aria-label="Mover pergunta para baixo">
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <input
        data-focus-key={`${field.id}:label`}
        aria-label={`Texto da pergunta ${index + 1}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        placeholder="Pergunta"
        maxLength={160}
        className={`${fieldClasses.md} text-base font-semibold`}
        value={field.label}
        onChange={event => onPatch({ label: event.target.value })}
        onKeyDown={event => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      {error ? <p id={errorId} role="alert" className="m-0 -mt-1 text-sm font-semibold text-danger">{error}</p> : null}

      {showDescription ? (
        <div className="flex items-center gap-1">
          <input
            data-focus-key={`${field.id}:description`}
            aria-label="Texto de ajuda da pergunta"
            placeholder="Texto de ajuda (ex.: só números)"
            maxLength={300}
            className={`${fieldClasses.sm} flex-1`}
            value={field.description ?? ""}
            onChange={event => onPatch({ description: event.target.value })}
          />
          <button
            type="button"
            className={iconButton}
            aria-label="Remover texto de ajuda"
            onClick={() => {
              setShowDescription(false);
              onPatch({ description: undefined });
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <FieldTypeSelect
        value={field.type}
        onChange={type => {
          const choice = type === "single_choice" || type === "multiple_choice";
          onPatch({ type, options: choice ? (field.options?.length ? field.options : [""]) : undefined });
          if (choice && !field.options?.length) onFocusKey(`${field.id}:opt:0`);
        }}
      />

      <AnswerArea field={field} onPatch={onPatch} onFocusKey={onFocusKey} />

      <div className="flex items-center justify-between gap-2">
        <AdminSwitch label="Obrigatória" checked={field.required} onChange={required => onPatch({ required })} />
        {!showDescription ? (
          <button
            type="button"
            className={`${buttonClasses.ghost.sm} px-2`}
            onClick={() => {
              setShowDescription(true);
              onFocusKey(`${field.id}:description`);
            }}
          >
            + Ajuda
          </button>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
        <div className="flex items-center gap-1">
          <button type="button" className={iconButton} onClick={onDuplicate} aria-label="Duplicar pergunta" title="Duplicar">
            <Copy size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${iconButton} hover:bg-danger/10 hover:text-danger`}
            disabled={total === 1}
            onClick={onRemove}
            aria-label="Excluir pergunta"
            title="Excluir"
          >
            <Trash2 size={17} aria-hidden="true" />
          </button>
        </div>
        <button type="button" className={buttonClasses.secondary.sm} onClick={onDone}>
          Concluir
        </button>
      </div>
    </div>
  );
}

function FieldTypeSelect({ value, onChange }: { value: FormFieldType; onChange: (type: FormFieldType) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const ActiveIcon = TYPE_ICONS[value];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Tipo de resposta"
        onClick={() => setOpen(current => !current)}
        className={`${fieldClasses.md} flex items-center gap-2.5 text-left ${open ? "border-primary ring-2 ring-primary/15" : ""}`}
      >
        <ActiveIcon size={17} aria-hidden="true" className="shrink-0 text-primary" />
        <span className="flex-1 truncate font-medium text-ink">{FORM_FIELD_LABELS[value]}</span>
        <ChevronDown size={17} aria-hidden="true" className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label="Tipo de resposta"
          className="absolute right-0 left-0 z-30 m-0 mt-1.5 grid list-none gap-0.5 rounded-xl border border-line bg-surface p-1.5 shadow-lg"
        >
          {(Object.entries(FORM_FIELD_LABELS) as [FormFieldType, string][]).map(([type, label]) => {
            const OptionIcon = TYPE_ICONS[type];
            const selected = type === value;
            return (
              <li key={type} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(type);
                    setOpen(false);
                  }}
                  className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    selected ? "bg-selection font-semibold text-primary" : "text-ink hover:bg-selection/60"
                  }`}
                >
                  <OptionIcon size={16} aria-hidden="true" className={selected ? "shrink-0 text-primary" : "shrink-0 text-muted"} />
                  <span className="flex-1 truncate">{label}</span>
                  {selected ? <Check size={15} aria-hidden="true" className="shrink-0 text-primary" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function AnswerArea({ field, onPatch, onFocusKey }: { field: FormField; onPatch: (change: Partial<FormField>) => void; onFocusKey: (key: string) => void }) {
  if (field.type === "boolean") {
    return (
      <p className="m-0 flex items-start gap-2.5 rounded-lg bg-canvas/60 px-3 py-2.5 text-sm text-muted">
        <Square size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
        A pessoa marca uma caixa com o texto da pergunta, como “Confirmo minha presença”.
      </p>
    );
  }

  if (!isChoiceField(field)) {
    return null;
  }

  const options = field.options ?? [];
  const Marker = field.type === "single_choice" ? Circle : Square;
  const setOptions = (next: string[]) => onPatch({ options: next });

  const insertOption = (at: number, values: string[] = [""]) => {
    const room = MAX_OPTIONS - options.length;
    if (room <= 0) return;
    const next = [...options];
    next.splice(at, 0, ...values.slice(0, room));
    setOptions(next);
    onFocusKey(`${field.id}:opt:${at + Math.min(values.length, room) - 1}`);
  };

  const onOptionKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Enter") {
      event.preventDefault();
      insertOption(index + 1);
    } else if (event.key === "Backspace" && !options[index] && options.length > 1) {
      event.preventDefault();
      setOptions(options.filter((_, i) => i !== index));
      onFocusKey(`${field.id}:opt:${Math.max(0, index - 1)}`);
    }
  };

  const seen = new Set<string>();

  return (
    <div className="grid gap-1">
      <ul className="m-0 grid list-none gap-1 p-0">
        {options.map((option, index) => {
          const key = option.trim().toLowerCase();
          const duplicate = Boolean(key) && seen.has(key);
          seen.add(key);
          return (
            <li key={index} className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
              <Marker size={18} aria-hidden="true" className="ml-1 text-muted" />
              <input
                data-focus-key={`${field.id}:opt:${index}`}
                aria-label={`Opção ${index + 1}`}
                placeholder={`Opção ${index + 1}`}
                maxLength={120}
                className={`${fieldClasses.sm} ${duplicate ? "border-warning" : ""}`}
                value={option}
                onChange={event => setOptions(options.map((item, i) => (i === index ? event.target.value : item)))}
                onKeyDown={event => onOptionKeyDown(event, index)}
                onPaste={event => {
                  const lines = event.clipboardData.getData("text").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
                  if (lines.length < 2) return;
                  event.preventDefault();
                  const next = [...options];
                  next.splice(index, option ? 0 : 1, ...lines);
                  setOptions(next.slice(0, MAX_OPTIONS));
                }}
              />
              <button
                type="button"
                className={iconButton}
                disabled={options.length === 1}
                onClick={() => setOptions(options.filter((_, i) => i !== index))}
                aria-label={`Remover opção ${index + 1}`}
              >
                <X size={16} aria-hidden="true" />
              </button>
              {duplicate ? <span className="col-start-2 -mt-0.5 text-xs font-semibold text-warning">Opção repetida, será ignorada.</span> : null}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={options.length >= MAX_OPTIONS}
        onClick={() => insertOption(options.length)}
        className="flex min-h-11 items-center gap-2 rounded-lg px-1 text-left text-sm font-semibold text-primary hover:bg-selection disabled:opacity-40"
      >
        <Marker size={18} aria-hidden="true" className="text-muted" />
        Adicionar opção
      </button>
      <p className="m-0 px-1 text-xs text-muted">Dica: Enter cria a próxima opção. Cole uma lista para adicionar várias de uma vez.</p>
    </div>
  );
}
