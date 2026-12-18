import { AdminNotice } from "./AdminNotice";
import { AlertTriangle, LoaderCircle, Trash2, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useId, useRef } from 'react';
import { buttonClasses } from '../../shared/styles/controls';

export function AdminConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Excluir',
  pendingLabel = 'Excluindo...',
  errorMessage = 'Não foi possível excluir. Tente novamente.',
  tone = 'danger',
  icon,
  pending,
  error,
  onClose,
  onConfirm,
  children,
}: {
  children?: ReactNode;
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  pendingLabel?: string;
  errorMessage?: string;
  tone?: 'danger' | 'primary';
  icon?: LucideIcon;
  pending: boolean;
  error?: Error | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const Icon = icon ?? (tone === 'danger' ? Trash2 : AlertTriangle);
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  const pendingRef = useRef(pending);
  closeRef.current = onClose;
  pendingRef.current = pending;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancel.current?.focus();
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); if (!pendingRef.current) closeRef.current(); }
      if (event.key !== 'Tab') return;
      const items = Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0]; const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.current?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !panel.current?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', listener);
    return () => {
      document.removeEventListener('keydown', listener); document.body.style.overflow = overflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
      else document.querySelector<HTMLButtonElement>('[data-admin-page-header] button')?.focus({ preventScroll: true });
    };
  }, [open]);
  if (!open) return null;
  return <div className="fixed inset-0 z-[90] grid place-items-center bg-black/30 p-4" onMouseDown={event => { if (event.target === event.currentTarget && !pending) onClose(); }}>
    <section ref={panel} role="alertdialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} aria-busy={pending} className="admin-theme max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto overscroll-contain rounded-2xl bg-surface p-5 shadow-xl">
      <Icon size={24} className={tone === 'danger' ? 'text-danger' : 'text-primary'} aria-hidden="true" />
      <h2 id={`${id}-title`} className="m-0 mt-3 font-display text-xl font-medium">{title}</h2>
      <p id={`${id}-description`} className="m-0 mt-2 break-words text-base leading-6 text-muted">{description}</p>
      {children}
      {error ? <AdminNotice className="mt-4">{errorMessage}</AdminNotice> : null}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button ref={cancel} type="button" disabled={pending} onClick={onClose} className={buttonClasses.secondary.md}>Cancelar</button>
        <button type="button" disabled={pending} onClick={onConfirm} className={tone === 'danger' ? buttonClasses.danger.md : buttonClasses.primary.md}>{pending ? <LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" /> : null}{pending ? pendingLabel : confirmLabel}</button>
      </div>
    </section>
  </div>;
}
