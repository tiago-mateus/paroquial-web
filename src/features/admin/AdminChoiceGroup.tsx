import { type LucideIcon } from "lucide-react";
import { useId } from "react";
import { AnimatedCheck } from "../../shared/components/AnimatedCheck";
import { classNames } from "../../shared/lib/classNames";

export type AdminChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
  icon?: LucideIcon;
};

type AdminChoiceGroupProps<T extends string> = {
  legend: string;
  value: T;
  options: readonly AdminChoiceOption<T>[];
  onChange: (value: T) => void;
  variant?: "pills" | "cards";
  columns?: 2 | 3;
  disabled?: boolean;
  className?: string;
};

/** Grupo de seleção única padronizado em pílulas ou cartões visuais. */
export function AdminChoiceGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
  variant = "pills",
  columns = 3,
  disabled = false,
  className,
}: AdminChoiceGroupProps<T>) {
  const name = useId();

  return (
    <fieldset disabled={disabled} className={classNames("m-0 min-w-0 border-0 p-0", className)}>
      <legend className="mb-2 p-0 text-sm font-semibold text-ink">{legend}</legend>
      {variant === "cards" ? (
        <div className={classNames("grid gap-2", columns === 2 ? "grid-cols-2" : "grid-cols-3")}>
          {options.map(({ value: optionValue, label, description, icon: Icon }) => {
            const selected = value === optionValue;
            return (
              <label key={optionValue} className={classNames("relative min-w-0", disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer")}>
                <input
                  type="radio"
                  name={name}
                  value={optionValue}
                  checked={selected}
                  disabled={disabled}
                  onChange={() => onChange(optionValue)}
                  className="peer sr-only"
                />
                <span className="flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-3 text-center text-xs font-semibold text-ink transition-all duration-150 hover:bg-selection/50 active:scale-[0.985] peer-checked:border-primary peer-checked:bg-selection peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus sm:text-sm motion-reduce:transition-none">
                  {Icon ? <Icon size={22} className="text-primary" aria-hidden="true" /> : null}
                  <span>{label}</span>
                  {description ? <span className="text-xs font-normal text-muted">{description}</span> : null}
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-1.5 top-1.5 hidden size-4 animate-check-pop place-items-center rounded-full bg-primary text-white peer-checked:grid sm:right-2 sm:top-2 motion-reduce:animate-none"
                >
                  {selected ? <AnimatedCheck size={11} strokeWidth={3} /> : null}
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map(({ value: optionValue, label }) => {
            const selected = value === optionValue;
            return (
              <label key={optionValue} className={disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}>
                <input
                  type="radio"
                  name={name}
                  value={optionValue}
                  checked={selected}
                  disabled={disabled}
                  onChange={() => onChange(optionValue)}
                  className="peer sr-only"
                />
                <span className="inline-flex min-h-11 items-center rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition-all duration-150 hover:bg-selection/40 active:scale-[0.985] peer-checked:border-primary peer-checked:bg-selection peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus motion-reduce:transition-none">
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
