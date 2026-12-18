import { useId, type ReactNode } from "react";
import { classNames } from "../../shared/lib/classNames";

type AdminSwitchProps = {
  label: ReactNode;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
  className?: string;
};

/** Toggle switch acessível com área de toque mínima de 44 px e pista visual real. */
export function AdminSwitch({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
  className,
}: AdminSwitchProps) {
  const id = useId();

  return (
    <label
      className={classNames(
        "flex min-h-11 items-start gap-3 py-2 text-sm",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        className,
      )}
    >
      <span className="relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center">
        <input
          role="switch"
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-labelledby={`${id}-label`}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="h-6 w-11 rounded-full border border-control-border bg-canvas transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus motion-reduce:transition-none"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0.5 top-0.5 size-5 rounded-full bg-surface shadow-xs transition-transform peer-checked:translate-x-5 motion-reduce:transition-none"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span id={`${id}-label`} className="block font-semibold text-ink [overflow-wrap:anywhere]">
          {label}
        </span>
        {hint ? (
          <span id={`${id}-hint`} className="mt-0.5 block font-normal text-muted">
            {hint}
          </span>
        ) : null}
      </span>
    </label>
  );
}
