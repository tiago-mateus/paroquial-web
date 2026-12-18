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

export function AdminSaveBar({ dirty, pending, invalid, saved, successMessage = "Alterações publicadas", error, errorMessage, pendingDetails, onDiscard, label = "Salvar alterações", placement = "fixed" }: AdminSaveBarProps) {
  const inline = placement === "inline";
  if (!inline && !dirty && !pending && !error) {
    return <p role="status" className={`m-0 flex items-center gap-2 pt-4 text-sm ${saved ? "text-success" : "text-muted"}`}><CheckCircle2 size={16} aria-hidden="true" />{saved ? successMessage : "Tudo salvo"}</p>;
  }
  let message = saved ? successMessage : "Tudo salvo";
  if (pending) message = onDiscard ? "Publicando…" : "Salvando alterações…";
  else if (error) message = errorMessage ?? "Não foi possível salvar. Suas alterações foram mantidas. Tente novamente.";
  else if (invalid) message = "Revise os campos indicados";
  else if (dirty) message = onDiscard ? "Alterações não publicadas" : "Alterações não salvas";
  if (dirty && pendingDetails) message += `${message.endsWith(".") || message.endsWith("…") ? "" : "."} ${pendingDetails}`;

  return <div className={inline
    ? "rounded-xl border border-line bg-surface px-3 py-2 sm:px-4"
    : "admin-save-bar fixed right-0 left-[var(--admin-sidebar-width)] z-30 mx-auto max-w-316 border-t border-line bg-surface px-4 py-3 md:px-6 xl:px-8"}>
    <div className={inline ? "grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" : "flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-3"}>
      <span role={error ? "alert" : "status"} className={`flex min-w-0 flex-1 items-start gap-2 text-sm leading-5 ${error || invalid ? "text-danger" : "text-muted"}`}>{error || invalid ? <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" /> : null}{message}</span>
      <div className={inline ? "flex flex-wrap items-center justify-end gap-2" : "contents"}>
        {onDiscard ? <button type="button" disabled={pending || !dirty} onClick={onDiscard} className={`${buttonClasses.ghost.md} disabled:text-muted disabled:hover:bg-transparent`}>Descartar</button> : null}
        <button type="submit" aria-busy={pending} disabled={pending || invalid || !dirty} className={`${buttonClasses.primary.md} disabled:bg-line disabled:text-muted ${inline ? "" : "max-[400px]:w-full"}`}>{pending ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}{pending && !inline ? "Salvando..." : label}</button>
      </div>
    </div>
  </div>;
}
