import { Check, ChevronDown, Clock3 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { buttonClasses, fieldClasses } from "../../../shared/styles/controls";

const QUICK_TIMES = ["07:00", "08:00", "09:00", "10:00", "17:00", "18:00", "19:00", "19:30", "20:00"];
const VALID_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const triggerClass = "mt-2 flex min-h-12 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-control-border bg-surface px-3 text-left text-base font-medium text-ink transition-all duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-focus aria-expanded:border-primary motion-reduce:transition-none";
const optionClass = "flex min-h-11 items-center justify-center gap-1 rounded-lg border px-2 text-sm font-semibold tabular-nums transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-primary aria-pressed:bg-selection aria-pressed:text-primary border-line bg-surface text-ink hover:border-primary motion-reduce:transition-none";

export function SchedulePickers({ dayLabel, timeLabel, day, time, options, onDayChange, onTimeChange }: {
  dayLabel: string; timeLabel: string; day: number; time: string; options: readonly string[];
  onDayChange: (value: number) => void; onTimeChange: (value: string) => void;
}) {
  const id = useId();
  const dayTrigger = useRef<HTMLButtonElement>(null);
  const timeTrigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState<"day" | "time" | null>(null);
  const [customTime, setCustomTime] = useState("");

  function close() {
    (open === "day" ? dayTrigger : timeTrigger).current?.focus();
    setOpen(null);
  }

  function selectTime(value: string) {
    onTimeChange(value);
    close();
  }

  function toggle(target: "day" | "time") {
    if (open === target) { close(); return; }
    if (target === "time") setCustomTime(VALID_TIME.test(time) ? time : "");
    setOpen(target);
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-x-3 gap-y-3" onKeyDown={event => {
      if (open && event.key === "Escape") { event.preventDefault(); close(); }
    }}>
      <div className="text-sm font-semibold text-ink">
        <span>Dia</span>
        <button ref={dayTrigger} type="button" aria-label={dayLabel} aria-expanded={open === "day"} aria-controls={open === "day" ? id : undefined} className={triggerClass} onClick={() => toggle("day")}>
          <span className="truncate">{options[day] ?? "Escolher"}</span>
          <ChevronDown size={16} className={`shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none ${open === "day" ? "rotate-180 text-primary" : ""}`} aria-hidden="true" />
        </button>
      </div>
      <div className="text-sm font-semibold text-ink">
        <span>Horário</span>
        <button ref={timeTrigger} type="button" aria-label={timeLabel} aria-expanded={open === "time"} aria-controls={open === "time" ? id : undefined} className={`${triggerClass} tabular-nums`} onClick={() => toggle("time")}>
          <span className={time ? "text-ink" : "text-muted"}>{time || "--:--"}</span>
          <Clock3 size={16} className="shrink-0 text-muted" aria-hidden="true" />
        </button>
      </div>
      {open && <div id={id} className="col-span-2 grid min-w-0 animate-signup-panel gap-3 border-t border-line pt-3 motion-reduce:animate-none" role="group" aria-label={open === "day" ? dayLabel : timeLabel}>
        {open === "day" ? (
          <div className="grid grid-cols-3 gap-2">
            {options.map((option, index) => <button key={option} type="button" aria-pressed={day === index} className={optionClass} onClick={() => { onDayChange(index); close(); }}>
              {day === index && <Check size={14} aria-hidden="true" className="shrink-0" />}<span>{option}</span>
            </button>)}
          </div>
        ) : <>
          <p className="m-0 text-xs font-semibold text-muted">Horários comuns</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {QUICK_TIMES.map(option => <button key={option} type="button" aria-pressed={time === option} className={optionClass} onClick={() => selectTime(option)}>{option}</button>)}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-custom`} className="text-xs font-semibold text-muted">Outro horário (24h)</label>
            <div className="flex items-center gap-2">
              <input id={`${id}-custom`} type="text" inputMode="numeric" autoComplete="off" placeholder="HH:MM" value={customTime} maxLength={5}
                className={`${fieldClasses.md} flex-1 tabular-nums`} onChange={event => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
                  setCustomTime(digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits);
                }} onKeyDown={event => {
                  if (event.key === "Enter") { event.preventDefault(); if (VALID_TIME.test(customTime)) selectTime(customTime); }
                }} />
              <button type="button" className={`${buttonClasses.primary.md} shrink-0 disabled:opacity-50`} disabled={!VALID_TIME.test(customTime)} onClick={() => selectTime(customTime)}>Aplicar</button>
            </div>
          </div>
        </>}
      </div>}
    </div>
  );
}
