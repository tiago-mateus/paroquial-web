import { ChevronDown, CreditCard, ExternalLink, LogOut, Sparkles, User } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const actionClass = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold focus-visible:outline-offset-[-2px]';

export function AdminHeader({ parishName, publicHref, onboardingHref, subscriptionHref, onSignOut, signingOut }: {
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

  return <header className="flex min-h-16 min-w-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
    <a href="#admin-main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-white">Pular para o conteúdo</a>
    <div className="min-w-0">
      <p className="m-0 line-clamp-2 text-sm leading-5 font-semibold text-ink [overflow-wrap:anywhere]">{parishName ?? 'Paróquia'}</p>
      <p className="m-0 text-xs leading-4 text-muted">Painel administrativo</p>
    </div>
    <div ref={account} className="relative z-[60] shrink-0"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null);
      }}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !expanded) return;
        event.preventDefault();
        event.stopPropagation();
        closeMenu();
      }}>
      <button ref={trigger} type="button" aria-label="Menu da conta" aria-expanded={expanded} aria-controls={menuId}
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
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-control-border bg-surface px-2 text-muted transition-colors hover:border-muted hover:bg-selection/60 active:border-primary active:bg-selection aria-expanded:border-primary aria-expanded:bg-selection">
        <span className="grid size-7 place-items-center rounded-full bg-primary text-white"><User size={16} aria-hidden="true" /></span>
        <ChevronDown size={16} aria-hidden="true" className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>
      <div id={menuId} hidden={!expanded}
        style={{ maxHeight: menu?.maxHeight }}
        className={`absolute right-0 w-52 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-sm ${menu?.above ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}>
        <Link to={publicHref} onClick={closeMenu} className={`${actionClass} text-ink hover:bg-selection/60 active:bg-selection`}>
          <ExternalLink size={16} className="shrink-0" aria-hidden="true" />Ver site público
        </Link>
        {onboardingHref && (
          <Link to={onboardingHref} onClick={closeMenu} className={`${actionClass} text-ink hover:bg-selection/60 active:bg-selection`}>
            <Sparkles size={16} className="shrink-0" aria-hidden="true" />Primeiros passos
          </Link>
        )}
        {subscriptionHref && (
          <Link to={subscriptionHref} onClick={closeMenu} className={`${actionClass} text-ink hover:bg-selection/60 active:bg-selection`}>
            <CreditCard size={16} className="shrink-0" aria-hidden="true" />Minha assinatura
          </Link>
        )}
        {onSignOut && <>
          <hr className="mx-2 my-1 border-0 border-t border-line" />
          <button type="button" disabled={signingOut} onClick={() => { closeMenu(); onSignOut(); }}
            className={`${actionClass} text-danger hover:bg-danger/10 active:bg-danger/15 disabled:opacity-60`}>
            <LogOut size={16} className="shrink-0" aria-hidden="true" />{signingOut ? 'Saindo…' : 'Sair da conta'}
          </button>
        </>}
      </div>
    </div>
  </header>;
}
