import { ChevronDown, Church, CreditCard, ExternalLink, IdCard, LogOut, Sparkles, User } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const actionClass = 'flex min-h-11 w-full touch-manipulation items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-offset-[-2px] motion-reduce:transition-none';

export function AdminHeader({ privatePreview, parishName, publicHref, parishDataHref, onboardingHref, subscriptionHref, onSignOut, signingOut }: {
  privatePreview?: boolean;
  parishDataHref?: string;
  parishName?: string;
  publicHref: string;
  onboardingHref?: string;
  subscriptionHref?: string;
  onSignOut?: () => void;
  signingOut: boolean;
}) {
  const menuId = useId();
  const account = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState<{ above: boolean; maxHeight: number } | null>(null);
  const expanded = menu !== null;

  useEffect(() => {
    if (!expanded) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !account.current?.contains(event.target)) setMenu(null);
    }

    function dismissOnViewportChange(event: Event) {
      if (event.target instanceof Node && account.current?.contains(event.target)) return;
      if (account.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
      setMenu(null);
    }

    document.addEventListener('pointerdown', dismissOutside);
    window.addEventListener('resize', dismissOnViewportChange);
    window.addEventListener('scroll', dismissOnViewportChange, true);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      window.removeEventListener('resize', dismissOnViewportChange);
      window.removeEventListener('scroll', dismissOnViewportChange, true);
    };
  }, [expanded]);

  function closeMenu() {
    trigger.current?.focus({ preventScroll: true });
    setMenu(null);
  }

  return (
    <header className="sticky top-0 z-30 flex min-h-14 min-w-0 items-center justify-between gap-3 border-b border-line/80 bg-surface/95 px-4 py-1.5 backdrop-blur-sm md:px-6 xl:px-8">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-white">
        Pular para o conteúdo
      </a>

      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-selection text-primary lg:hidden" aria-hidden="true">
          <Church size={17} />
        </span>
        <div className="min-w-0">
          <p className="m-0 truncate text-sm font-semibold leading-5 text-ink">
            {parishName ?? 'Paróquia'}
          </p>
        </div>
      </div>

      <div
        ref={account}
        className="relative z-[60] shrink-0"
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null);
        }}
        onKeyDown={event => {
          if (event.key !== 'Escape' || !expanded) return;
          event.preventDefault();
          event.stopPropagation();
          closeMenu();
        }}
      >
        <button
          ref={trigger}
          type="button"
          aria-label="Menu da conta"
          aria-expanded={expanded}
          aria-controls={menuId}
          onClick={event => {
            if (expanded) {
              closeMenu();
              return;
            }
            const { top, bottom } = event.currentTarget.getBoundingClientRect();
            const spaceBelow = window.innerHeight - bottom - 16;
            const spaceAbove = top - 16;
            const above = spaceBelow < 112 && spaceAbove > spaceBelow;
            setMenu({ above, maxHeight: above ? spaceAbove : spaceBelow });
            event.currentTarget.focus({ preventScroll: true });
          }}
          className="inline-flex min-h-11 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-line bg-surface pl-1.5 pr-2.5 text-muted transition-colors hover:border-control-border/60 hover:bg-selection/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-expanded:border-primary/40 aria-expanded:bg-selection/70 motion-reduce:transition-none"
        >
          <span className="grid size-7 place-items-center rounded-full bg-primary text-white">
            <User size={15} aria-hidden="true" />
          </span>
          <ChevronDown size={15} aria-hidden="true" className={`transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`} />
        </button>

        <div
          id={menuId}
          hidden={!expanded}
          style={{ maxHeight: menu?.maxHeight }}
          className={`absolute right-0 w-56 max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-1.5 shadow-lg ${menu?.above ? 'bottom-full mb-2' : 'top-full mt-2'}`}
        >
          {parishName ? (
            <div className="mb-1 border-b border-line/70 px-3 py-2">
              <p className="m-0 truncate text-xs font-semibold text-ink">{parishName}</p>
              <p className="m-0 text-[11px] text-muted">Painel administrativo</p>
            </div>
          ) : null}
          <Link to={publicHref} onClick={closeMenu} className={`${actionClass} text-ink hover:bg-selection/60 active:bg-selection`}>
            <ExternalLink size={16} className="shrink-0 text-muted" aria-hidden="true" />
            {privatePreview ? "Visualizar prévia" : "Ver site público"}
          </Link>
          {parishDataHref && (
            <Link to={parishDataHref} onClick={closeMenu} className={`${actionClass} text-ink hover:bg-selection/60 active:bg-selection`}>
              <IdCard size={16} className="shrink-0 text-muted" aria-hidden="true" />
              Dados e contato
            </Link>
          )}
          {onboardingHref && (
            <Link to={onboardingHref} onClick={closeMenu} className={`${actionClass} text-ink hover:bg-selection/60 active:bg-selection`}>
              <Sparkles size={16} className="shrink-0 text-muted" aria-hidden="true" />
              Primeiros passos
            </Link>
          )}
          {subscriptionHref && (
            <Link to={subscriptionHref} onClick={closeMenu} className={`${actionClass} text-ink hover:bg-selection/60 active:bg-selection`}>
              <CreditCard size={16} className="shrink-0 text-muted" aria-hidden="true" />
              Minha assinatura
            </Link>
          )}
          {onSignOut && (
            <>
              <hr className="mx-2 my-1 border-0 border-t border-line/70" />
              <button
                type="button"
                disabled={signingOut}
                onClick={() => { closeMenu(); onSignOut(); }}
                className={`${actionClass} text-danger hover:bg-danger/10 active:bg-danger/15 disabled:opacity-60`}
              >
                <LogOut size={16} className="shrink-0" aria-hidden="true" />
                {signingOut ? 'Saindo…' : 'Sair da conta'}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
