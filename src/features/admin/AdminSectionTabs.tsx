import { NavLink, useLocation, useParams } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { adminNavigation } from './adminNavigation';

export function AdminSectionTabs({ compact = false }: { compact?: boolean }) {
  const { tenantSlug = '' } = useParams();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const active = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const container = active?.parentElement;
    if (!active || !container) return;
    // Scroll only the tab strip: scrollIntoView can also move the page below its sticky header.
    const revealActive = () => {
      const tab = active.getBoundingClientRect();
      const strip = container.getBoundingClientRect();
      if (tab.left < strip.left) container.scrollLeft -= Math.ceil(strip.left - tab.left);
      else if (tab.right > strip.right) container.scrollLeft += Math.ceil(tab.right - strip.right);
    };
    revealActive();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(revealActive);
    observer.observe(container);
    for (const item of container.children) observer.observe(item);
    return () => observer.disconnect();
  }, [pathname]);
  const base = `/${tenantSlug}/admin`;
  const path = pathname.slice(base.length).replace(/^\/|\/$/g, "");
  const section = adminNavigation.find(item => item.items.some(tab => tab.path === path))
    ?? adminNavigation.find(item => item.path && item.path === path.split("/")[0]);
  if (!section?.items.length) return null;
  return <nav ref={navRef} aria-label={section.navigationLabel} className={`mx-auto max-w-316 px-4 md:px-6 lg:hidden xl:px-8 ${compact ? '' : 'pt-1'}`}>
    <div className="flex gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[375px]:gap-5">
      {section.items.map(({label,path}) => <NavLink key={path} end to={`${base}/${path}`} className={({isActive}) => `flex min-h-11 flex-none items-center border-b-2 py-2 text-sm whitespace-nowrap transition-colors focus-visible:-outline-offset-2 motion-reduce:transition-none ${isActive ? 'border-primary font-semibold text-primary' : 'border-transparent text-muted hover:border-line hover:text-primary'}`}>{label}</NavLink>)}
    </div>
  </nav>;
}
