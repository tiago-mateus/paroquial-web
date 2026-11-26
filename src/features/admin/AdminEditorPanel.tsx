import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { buttonClasses } from '../../shared/styles/controls';

/** Closing retains the page draft; the native dialog provides focus containment. */
export function AdminEditorPanel({ title, children, onClose, invalid = false }: {
  title: string; children: ReactNode; onClose: () => void; invalid?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return createPortal(<dialog ref={ref} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) {
      const box = event.currentTarget.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose();
    } }}
    className="admin-theme fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-hidden rounded-t-2xl border-0 bg-surface p-0 text-ink backdrop:bg-black/30 md:inset-y-0 md:left-auto md:right-0 md:h-dvh md:max-h-dvh md:w-[min(42rem,90vw)] md:rounded-none">
    <div className="flex max-h-[90dvh] flex-col md:h-full md:max-h-dvh">
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4">
        <h2 id={titleId} className="m-0 font-display text-2xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Fechar edição" className={`${buttonClasses.ghost.md} min-w-11 px-2`}><X size={20} aria-hidden="true" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 md:p-6">{children}</div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <p className={`m-0 flex-1 text-sm ${invalid ? 'text-danger' : 'text-muted'}`}>{invalid ? 'Revise os campos indicados antes de salvar.' : 'Os ajustes ficam na edição até você salvar.'}</p>
        <button type="button" onClick={onClose} className={buttonClasses.primary.md}>Concluir</button>
      </div>
    </div>
  </dialog>, document.body);
}
