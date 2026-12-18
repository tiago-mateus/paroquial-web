import { AlertCircle, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { buttonClasses } from "../../shared/styles/controls";
import { classNames } from "../../shared/lib/classNames";

type AdminLoadingStateProps = {
  label?: string;
  variant?: "form" | "cards" | "list" | "dashboard";
  className?: string;
};

/** Estado de carregamento estrutural padronizado para telas administrativas. */
export function AdminLoadingState({
  label = "Carregando…",
  variant = "form",
  className,
}: AdminLoadingStateProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={classNames("animate-pulse motion-reduce:animate-none", className)}
    >
      {variant === "cards" ? (
        <div className="grid gap-6 pt-2 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="overflow-hidden rounded-2xl border border-line bg-surface p-5">
              <span className="block h-5 w-2/3 rounded bg-selection" />
              <span className="mt-4 block h-4 w-full rounded bg-selection/70" />
              <span className="mt-2 block h-4 w-4/5 rounded bg-selection/70" />
              <span className="mt-5 block h-10 w-24 rounded-xl bg-selection/50" />
            </div>
          ))}
        </div>
      ) : variant === "list" ? (
        <div className="divide-y divide-line rounded-2xl border border-line bg-surface" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-center gap-3 p-4">
              <span className="size-10 shrink-0 rounded-xl bg-selection/60" />
              <div className="min-w-0 flex-1 space-y-2">
                <span className="block h-4 w-1/3 rounded bg-selection" />
                <span className="block h-3.5 w-2/3 rounded bg-selection/60" />
              </div>
            </div>
          ))}
        </div>
      ) : variant === "dashboard" ? (
        <div className="grid gap-6 @4xl/admin:grid-cols-[minmax(0,1.8fr)_minmax(18rem,1fr)]" aria-hidden="true">
          <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
            <span className="block h-6 w-40 rounded bg-selection" />
            <span className="block h-16 w-full rounded-xl bg-selection/60" />
            <span className="block h-16 w-full rounded-xl bg-selection/60" />
          </div>
          <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
            <span className="block h-6 w-36 rounded bg-selection" />
            <span className="block h-14 w-full rounded-xl bg-selection/60" />
            <span className="block h-14 w-full rounded-xl bg-selection/60" />
          </div>
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-hidden="true">
          <span className="block h-6 w-48 rounded bg-selection" />
          <div className="grid gap-4 sm:grid-cols-2">
            <span className="block h-12 rounded-xl bg-selection/60 sm:col-span-2" />
            <span className="block h-12 rounded-xl bg-selection/60" />
            <span className="block h-12 rounded-xl bg-selection/60" />
          </div>
        </div>
      )}
      <span className="sr-only">{label}</span>
    </div>
  );
}

type AdminErrorStateProps = {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
  className?: string;
};

/** Estado de erro padronizado com recuperação explícita. */
export function AdminErrorState({
  title,
  description = "Verifique sua conexão e tente novamente em instantes.",
  onRetry,
  retryLabel = "Tentar novamente",
  compact = false,
  className,
}: AdminErrorStateProps) {
  return (
    <div
      role="alert"
      className={classNames(
        "px-4 py-10 text-center",
        compact ? "border-t border-line" : "rounded-2xl border border-line bg-surface",
        className,
      )}
    >
      <span className="mx-auto grid size-11 place-items-center rounded-xl bg-danger/10 text-danger" aria-hidden="true">
        <AlertCircle size={20} />
      </span>
      <p className="m-0 mt-3 text-base font-semibold text-ink">{title}</p>
      {description ? <p className="mx-auto mb-0 mt-1 max-w-md text-sm leading-5 text-muted">{description}</p> : null}
      {onRetry ? (
        <button type="button" onClick={onRetry} className={`${buttonClasses.primary.md} mt-4`}>
          <RefreshCw size={15} aria-hidden="true" />
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

type AdminEmptyStateProps = {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
};

/** Estado vazio informativo para coleções administrativas. */
export function AdminEmptyState({ icon, title, description, action, className }: AdminEmptyStateProps) {
  return (
    <div className={classNames("rounded-2xl border border-line bg-surface px-5 py-10 text-center", className)}>
      <span className="mx-auto grid size-11 place-items-center rounded-xl bg-selection/50 text-muted" aria-hidden="true">
        {icon}
      </span>
      <p className="m-0 mt-3 text-base font-semibold text-ink">{title}</p>
      <p className="mx-auto mb-0 mt-1 max-w-md text-sm leading-5 text-muted">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
