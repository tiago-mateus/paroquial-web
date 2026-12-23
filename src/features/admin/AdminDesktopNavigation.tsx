import { launchMode } from "../../shared/launchMode";
import { Church, CreditCard, IdCard, Sparkles } from 'lucide-react';
import { Link, NavLink, useLocation, useParams } from 'react-router-dom';
import { adminNavigation } from './adminNavigation';

/** Persistent desktop sidebar. The existing bottom navigation serves mobile. */
export function AdminDesktopNavigation() {
  const { tenantSlug = '' } = useParams();
  const { pathname } = useLocation();
  const base = `/${tenantSlug}/admin`;
  const linkStyle = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${isActive ? 'bg-selection font-semibold text-primary' : 'text-muted hover:bg-selection/60 hover:text-ink'}`;

  return <aside data-admin-navigation aria-label="Menu administrativo" className="fixed inset-y-0 left-0 z-40 hidden w-[var(--admin-sidebar-width)] flex-col border-r border-line bg-surface lg:flex">
    <div className="flex min-h-16 shrink-0 flex-col items-start justify-center border-b border-line px-6">
      <Link to={base} aria-label="Paroquial, painel administrativo" className="inline-flex min-h-11 items-center gap-2 text-xl font-bold tracking-tight text-primary"><Church size={25} aria-hidden="true" />paroquial.</Link>
    </div>
    <nav aria-label="Navegação administrativa desktop" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 [scrollbar-width:thin] xl:p-4">
      <ul className="m-0 grid list-none gap-3 p-0">
        {adminNavigation.map(({ label, path, icon: Icon, items }) => {
          const href = path ? `${base}/${path}` : base;
          const isDirect = (item: { label: string; path: string }) => item.path === path && item.label === label;
          const subItems = items.filter((item) => !isDirect(item));
          const hasDirectPage = items.some(isDirect);
          const sectionActive = Boolean(items.length && (
            pathname === href
            || items.some((item) => pathname === `${base}/${item.path}` || pathname.startsWith(`${base}/${item.path}/`))
          ));
          return <li key={label}>
          <NavLink
            to={href}
            end={!path || items.length > 0}
            className={items.length
              ? ({ isActive }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive && hasDirectPage ? 'bg-selection text-primary' : isActive || sectionActive ? 'text-primary' : 'text-ink hover:bg-selection/60'}`
              : linkStyle}
          ><Icon size={20} className="shrink-0" aria-hidden="true" />{label}</NavLink>
          {subItems.length ? <ul className="m-0 mt-0.5 ml-[1.375rem] grid list-none gap-0.5 border-l border-line p-0 pl-2">{subItems.map((item) => <li key={item.path}><NavLink to={`${base}/${item.path}`} end className={linkStyle}>{item.label}</NavLink></li>)}</ul> : null}
        </li>;
        })}
      </ul>
      <div className="mt-4 grid gap-1 border-t border-line pt-3">
        <NavLink to={`${base}/paroquia/dados`} className={linkStyle}><IdCard size={20} className="shrink-0" aria-hidden="true" />Dados e contato</NavLink>
        {!launchMode ? <>
        <NavLink to={`${base}/boas-vindas`} className={linkStyle}><Sparkles size={20} className="shrink-0" aria-hidden="true" />Primeiros passos</NavLink>
        <NavLink to={`${base}/assinatura`} className={linkStyle}><CreditCard size={20} className="shrink-0" aria-hidden="true" />Minha assinatura</NavLink>
        </> : null}
      </div>
    </nav>
  </aside>;
}
