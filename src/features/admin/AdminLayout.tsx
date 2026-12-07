import { Suspense, useState } from 'react';
import { ExternalLink, LogOut } from 'lucide-react';
import { LaunchDataBoundary } from '../../app/LaunchDataBoundary';
import { RouteLoading } from '../../app/RouteLoading';
import { RequireAdmin } from '../auth/RequireAdmin';
import { logout } from '../auth/auth.api';
import { freemiumEnabled, launchMode, localAdminAccess } from '../../shared/launchMode';
import { Link, Outlet, useParams } from 'react-router-dom';
import { publicParishRootPath } from '../../shared/lib/publicParishRoutes';
import { AppToaster } from '../../shared/components/AppToaster';
import { BottomNavigation } from '../../shared/components/BottomNavigation';
import { adminNavigation } from './adminNavigation';
import { SubscriptionBanner } from '../subscription/SubscriptionBanner';
import { AdminDesktopNavigation } from './AdminDesktopNavigation';
import { useApplyParishTheme } from '../../shared/theme/parishTheme';
import { usePublicTenant } from '../../shared/hooks/usePublicTenant';

export function AdminRoute() {
  const { tenantSlug = '' } = useParams();
  return <RequireAdmin><LaunchDataBoundary tenant={tenantSlug}><AdminLayout key={tenantSlug} /></LaunchDataBoundary></RequireAdmin>;
}

export function AdminLayout() {
  const { tenantSlug = '' } = useParams();
  useApplyParishTheme(tenantSlug);
  const parish = usePublicTenant(tenantSlug, { retry: false });
  const base = `/${tenantSlug}/admin`;
  const [status, setStatus] = useState<"idle" | "pending" | "error">("idle");

  async function signOut() {
    if (status === "pending") return;
    setStatus("pending");
    try {
      await logout();
      window.location.replace("/login");
    } catch {
      setStatus("error");
    }
  }

  const signOutButton = localAdminAccess ? null : <button type="button" disabled={status === "pending"} onClick={() => void signOut()} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-ink hover:bg-selection disabled:opacity-60">
    <LogOut size={18} className="shrink-0" aria-hidden="true" />{status === "pending" ? "Saindo…" : "Sair"}
  </button>;
  const signOutError = status === "error" ? <p role="alert" className="m-0 px-3 pb-2 text-sm text-danger">Não foi possível sair. Tente novamente.</p> : null;

  return <>
    <div className={`admin-workspace min-h-dvh min-w-0 bg-canvas text-ink lg:pl-[var(--admin-sidebar-width)] ${parish.data?.name ? "max-lg:[--admin-header-offset:73px]" : ""}`}>
      <AdminDesktopNavigation parishName={parish.data?.name} accountActions={<>{signOutButton}{signOutError}</>} />
      <header aria-label="Ações da conta" className="border-b border-line bg-surface lg:hidden">
        <a href="#admin-main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-10 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-white">Pular para o conteúdo</a>
        <div className="flex flex-wrap items-center justify-between gap-x-2 px-2">
          <Link to={publicParishRootPath(tenantSlug)} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-selection">Ver site público<ExternalLink size={16} className="shrink-0" aria-hidden="true" /></Link>
          {signOutButton}
        </div>
        {parish.data?.name && <p className="mb-2 mt-0 truncate px-5 text-sm font-semibold text-muted">{parish.data.name}</p>}
        {signOutError}
      </header>
      {parish.isError && !parish.data && <div className="flex flex-wrap items-center gap-x-3 border-b border-line px-5 py-1 text-sm">
        <p className="m-0 text-danger" role="alert">Não foi possível carregar os dados da paróquia.</p>
        <button type="button" className="min-h-11 font-semibold text-primary underline" onClick={() => void parish.refetch()}>Tentar novamente</button>
      </div>}
      {!localAdminAccess && !launchMode && !freemiumEnabled && <SubscriptionBanner />}
      <main id="admin-main" tabIndex={-1} className="@container/admin m-0 min-w-0 max-w-none p-0 pb-[var(--admin-nav-offset)] focus:outline-none"><Suspense fallback={<RouteLoading />}><Outlet /></Suspense></main>
      <div className="lg:hidden"><BottomNavigation variant="public" label="Navegação principal" items={adminNavigation.map(({label,path,icon}) => ({label,icon,href:path ? `${base}/${path}` : base,end:!path}))} /></div>
    </div>
    <AppToaster />
  </>;
}
