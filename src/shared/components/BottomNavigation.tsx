import type { LucideIcon } from 'lucide-react';
import { Church } from 'lucide-react';
import { NavLink } from 'react-router-dom';

type NavigationItem = { label: string; href: string; icon: LucideIcon; end?: boolean; active?: boolean };

/** Native page links, with a quieter mobile treatment for public pages. */
export function BottomNavigation({ items, label, variant = 'default' }: { items: NavigationItem[]; label: string; variant?: 'default' | 'public' }) {
  const columns = items.length === 5
    ? 'max-w-2xl grid-cols-[1fr_1fr_minmax(max-content,1fr)_1fr_1fr] max-[360px]:[&>a]:px-0 max-[360px]:[&>a]:text-xs'
    : 'max-w-xl grid-cols-4';
  const isPublic = variant === 'public';
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface px-2 pb-[env(safe-area-inset-bottom,0px)] md:px-6">
      <div className="mx-auto flex min-h-[71px] max-w-6xl items-center justify-center gap-4">
      <span aria-hidden="true" className="mr-auto hidden items-center gap-2 text-lg font-bold tracking-tight text-primary lg:inline-flex"><Church size={23} strokeWidth={1.7} />paroquial.</span>
      <div className={`grid w-full min-w-0 items-center gap-1 py-1.5 md:gap-2 ${columns}`}>
        {items.map(({ label: text, href, icon: Icon, end, active: activeOverride }) => (
          <NavLink
            key={href}
            to={href}
            end={end}
            aria-current={activeOverride ? 'page' : undefined}
            className={({ isActive }) => {
              const active = activeOverride ?? isActive;
              return `group flex min-h-14 min-w-0 flex-col items-center justify-center rounded-xl text-[0.8125rem] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none md:min-h-12 md:flex-row ${isPublic
                ? `gap-1 px-1 text-center font-medium leading-[1.375] md:gap-2 md:px-3 md:py-0 ${active ? 'text-ink md:bg-primary md:text-white md:font-bold' : 'text-muted hover:text-ink md:hover:bg-selection'}`
                : `gap-1 px-2 ${active ? 'bg-selection font-bold text-primary' : 'text-muted hover:bg-canvas hover:text-ink'}`}`;
            }}
          >
            {({ isActive }) => {
              const active = activeOverride ?? isActive;
              return <>
              {isPublic ? (
                <span className={`grid h-[32px] w-[64px] max-w-full shrink-0 place-items-center rounded-full transition-colors duration-150 motion-reduce:transition-none md:h-5 md:w-5 md:rounded-none ${active ? 'bg-accent text-accent-ink group-active:bg-accent/80 md:bg-transparent md:text-inherit md:group-active:bg-transparent' : 'group-hover:bg-selection/50 group-active:bg-selection md:group-hover:bg-transparent md:group-active:bg-transparent'}`}>
                  <Icon size={22} strokeWidth={active ? 2 : 1.75} aria-hidden="true" className="md:size-5 md:stroke-[1.5]" />
                </span>
              ) : <Icon size={20} strokeWidth={1.5} aria-hidden="true" />}
              <span className={`min-w-0 [overflow-wrap:anywhere] ${isPublic && active ? 'font-bold' : ''}`}>{text}</span>
            </>;
            }}
          </NavLink>
        ))}
      </div>
      </div>
    </nav>
  );
}
