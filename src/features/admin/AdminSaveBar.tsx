import { CheckCircle2, CircleAlert, LoaderCircle, Save } from "lucide-react";
import { buttonClasses } from "../../shared/styles/controls";

type AdminSaveBarProps = {
  dirty: boolean;
  pending: boolean;
  invalid?: boolean;
  saved: boolean;
  successMessage?: string;
  error?: Error | null;
  errorMessage?: string;
  pendingDetails?: string;
  onDiscard?: () => void;
  label?: string;
  placement?: "fixed" | "inline";
};

export function AdminSaveBar({
  dirty,
  pending,
  invalid,
  saved,
  successMessage = "Alterações publicadas",
  error,
  errorMessage,
  pendingDetails,
  onDiscard,
  label = "Salvar alterações",
  placement = "fixed",
}: AdminSaveBarProps) {
  const inline = placement === "inline";
  if (!inline && !dirty && !pending && !error) {
    return (
      <div className="pt-4">
        <p
          role="status"
          className={`m-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            saved ? "bg-selection text-primary" : "bg-canvas text-muted"
          }`}
        >
          <CheckCircle2 size={14} aria-hidden="true" />
          {saved ? successMessage : "Tudo salvo"}
        </p>
      </div>
    );
  }

  let message = saved ? successMessage : "Tudo salvo";
  if (pending) message = onDiscard ? "Publicando…" : "Salvando alterações…";
  else if (error) message = errorMessage ?? "Não foi possível salvar. Suas alterações foram mantidas. Tente novamente.";
  else if (invalid) message = "Revise os campos indicados";
  else if (dirty) message = onDiscard ? "Alterações não publicadas" : "Alterações não salvas";
  if (dirty && pendingDetails) message += `${message.endsWith(".") || message.endsWith("…") ? "" : "."} ${pendingDetails}`;

  if (inline) {
    return (
      <div className="rounded-xl border border-line bg-surface px-3 py-2 sm:px-4">
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <span
            role={error ? "alert" : "status"}
            className={`flex min-w-0 flex-1 items-center gap-2 text-sm leading-5 ${error || invalid ? "text-danger" : "text-muted"}`}
          >
            {error || invalid ? (
              <CircleAlert size={16} className="shrink-0" aria-hidden="true" />
            ) : dirty ? (
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent ring-3 ring-accent/30" />
            ) : null}
            {message}
          </span>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {onDiscard ? (
              <button
                type="button"
                disabled={pending || !dirty}
                onClick={onDiscard}
                className={`${buttonClasses.ghost.md} disabled:text-muted disabled:hover:bg-transparent`}
              >
                Descartar
              </button>
            ) : null}
            <button
              type="submit"
              aria-busy={pending}
              disabled={pending || invalid || !dirty}
              className={`${buttonClasses.primary.md} disabled:bg-line disabled:text-muted`}
            >
              {pending ? (
                <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Save size={16} aria-hidden="true" />
              )}
              {label}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-save-bar pointer-events-none fixed right-0 left-[var(--admin-sidebar-width)] z-30 px-3 pb-3 md:px-6 md:pb-4">
      <div className="pointer-events-auto mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-2xl border border-line bg-surface/95 px-4 py-2.5 shadow-[0_12px_32px_-8px_rgb(22_59_49/0.22)] backdrop-blur-md">
        <span
          role={error ? "alert" : "status"}
          className={`flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium leading-5 ${
            error || invalid ? "text-danger" : "text-ink"
          }`}
        >
          {error || invalid ? (
            <CircleAlert size={17} className="shrink-0" aria-hidden="true" />
          ) : pending ? (
            <LoaderCircle size={16} className="shrink-0 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent ring-3 ring-accent/30" />
          )}
          <span className="min-w-0">{message}</span>
        </span>
        <div className="flex flex-wrap items-center gap-2 max-[420px]:w-full max-[420px]:justify-end">
          {onDiscard ? (
            <button
              type="button"
              disabled={pending || !dirty}
              onClick={onDiscard}
              className={`${buttonClasses.ghost.md} px-3 disabled:text-muted disabled:hover:bg-transparent`}
            >
              Descartar
            </button>
          ) : null}
          <button
            type="submit"
            aria-busy={pending}
            disabled={pending || invalid || !dirty}
            className={`${buttonClasses.primary.md} disabled:bg-line disabled:text-muted max-[420px]:flex-1`}
          >
            {pending ? (
              <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Save size={16} aria-hidden="true" />
            )}
            {pending ? "Salvando..." : label}
          </button>
        </div>
      </div>
    </div>
  );
}
