import { ArrowDown, ArrowUp, CalendarClock, Plus, Trash2 } from "lucide-react";
import type { ConfessionScheduleItem } from "../../shared/api/tenants";
import { fieldClassName, fieldErrorClassName, labelClassName } from "./AdminFormStyles";
import type { ConfessionScheduleErrors } from "./confessionSchedule";

export function ConfessionScheduleEditor({
  items,
  onChange,
  errors = {},
  disabled = false,
  idPrefix,
  compact = false,
}: {
  items: ConfessionScheduleItem[];
  onChange: (items: ConfessionScheduleItem[]) => void;
  errors?: ConfessionScheduleErrors;
  disabled?: boolean;
  idPrefix: string;
  compact?: boolean;
}) {
  const updateItem = (index: number, patch: Partial<ConfessionScheduleItem>) =>
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="text-sm font-semibold text-muted">
          {items.length ? `${items.length} ${items.length === 1 ? "horário configurado" : "horários configurados"}` : "Nenhum horário configurado"}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange([...items, { dayLabel: "", startTime: "", endTime: "" }])}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-primary transition hover:bg-selection/50 disabled:opacity-50"
        >
          <Plus size={15} aria-hidden="true" />
          Adicionar horário
        </button>
      </div>
      {items.length ? (
        <div className="mt-2 divide-y divide-line/60 border-y border-line">
          {items.map((item, index) => {
            const itemErrors = errors[index] ?? {};
            return (
              <div
                key={index}
                className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-3 py-4 ${
                  compact ? "" : "lg:grid-cols-[minmax(12rem,1fr)_8rem_8rem_auto]"
                }`}
              >
                <label className={`${labelClassName} col-span-3 ${compact ? "" : "lg:col-span-1"}`}>
                  Dias ou período
                  <input
                    aria-label="Dias ou período"
                    required
                    disabled={disabled}
                    value={item.dayLabel ?? ""}
                    onChange={(event) => updateItem(index, { dayLabel: event.target.value })}
                    placeholder="Ex.: Quarta a sexta"
                    aria-invalid={Boolean(itemErrors.dayLabel)}
                    aria-describedby={itemErrors.dayLabel ? `${idPrefix}-${index}-day-error` : undefined}
                    className={`${fieldClassName} ${itemErrors.dayLabel ? "border-danger" : ""}`}
                  />
                  {itemErrors.dayLabel ? (
                    <span id={`${idPrefix}-${index}-day-error`} className={fieldErrorClassName}>
                      {itemErrors.dayLabel}
                    </span>
                  ) : null}
                </label>
                <label className={labelClassName}>
                  Início
                  <input
                    aria-label="Início"
                    required
                    disabled={disabled}
                    type="time"
                    value={item.startTime ?? ""}
                    onChange={(event) => updateItem(index, { startTime: event.target.value })}
                    aria-invalid={Boolean(itemErrors.startTime)}
                    aria-describedby={itemErrors.startTime ? `${idPrefix}-${index}-start-error` : undefined}
                    className={`${fieldClassName} ${itemErrors.startTime ? "border-danger" : ""}`}
                  />
                  {itemErrors.startTime ? (
                    <span id={`${idPrefix}-${index}-start-error`} className={fieldErrorClassName}>
                      {itemErrors.startTime}
                    </span>
                  ) : null}
                </label>
                <label className={labelClassName}>
                  Término
                  <input
                    aria-label="Término"
                    required
                    disabled={disabled}
                    type="time"
                    value={item.endTime ?? ""}
                    onChange={(event) => updateItem(index, { endTime: event.target.value })}
                    aria-invalid={Boolean(itemErrors.endTime)}
                    aria-describedby={itemErrors.endTime ? `${idPrefix}-${index}-end-error` : undefined}
                    className={`${fieldClassName} ${itemErrors.endTime ? "border-danger" : ""}`}
                  />
                  {itemErrors.endTime ? (
                    <span id={`${idPrefix}-${index}-end-error`} className={fieldErrorClassName}>
                      {itemErrors.endTime}
                    </span>
                  ) : null}
                </label>
                <div className="mt-[1.35rem] flex items-center gap-0.5">
                  {items.length > 1 ? (
                    <>
                      <button
                        type="button"
                        disabled={disabled || index === 0}
                        onClick={() => moveItem(index, index - 1)}
                        aria-label={`Mover ${item.dayLabel || `horário ${index + 1}`} para cima`}
                        className="grid h-11 w-9 place-items-center rounded-xl text-muted transition hover:bg-selection disabled:opacity-40"
                      >
                        <ArrowUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={disabled || index === items.length - 1}
                        onClick={() => moveItem(index, index + 1)}
                        aria-label={`Mover ${item.dayLabel || `horário ${index + 1}`} para baixo`}
                        className="grid h-11 w-9 place-items-center rounded-xl text-muted transition hover:bg-selection disabled:opacity-40"
                      >
                        <ArrowDown size={15} aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
                    aria-label={`Remover ${item.dayLabel || `horário ${index + 1}`}`}
                    className="grid h-11 w-11 place-items-center rounded-xl text-danger transition hover:bg-danger/10 disabled:opacity-50"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-2 border-y border-line px-4 py-7 text-center">
          <CalendarClock size={21} className="mx-auto text-muted" aria-hidden="true" />
          <p className="m-0 mt-2 text-sm font-semibold text-muted">
            O botão continuará visível, mas informará que não há horários publicados.
          </p>
        </div>
      )}
    </div>
  );
}
