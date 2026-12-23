import { useCommercialStatus } from "./dashboard/useCommercialStatus";
import { Suspense, useState } from 'react';
import { LaunchDataBoundary } from '../../app/LaunchDataBoundary';
import { RouteLoading } from '../../app/RouteLoading';
import { RequireAdmin } from '../auth/RequireAdmin';
import { logout } from '../auth/auth.api';
import { freemiumEnabled, launchMode, localAdminAccess } from '../../shared/launchMode';
import { Outlet, useLocation, useParams } from 'react-router-dom';
import { publicParishRootPath } from '../../shared/lib/publicParishRoutes';
import { AppToaster } from '../../shared/components/AppToaster';
import { BottomNavigation } from '../../shared/components/BottomNavigation';
import { adminNavigation } from './adminNavigation';
import { SubscriptionBanner } from '../subscription/SubscriptionBanner';
import { AdminDesktopNavigation } from './AdminDesktopNavigation';
import { AdminHeader } from './AdminHeader';
import { useApplyParishTheme } from '../../shared/theme/parishTheme';
import { usePublicTenant } from '../../shared/hooks/usePublicTenant';

export function AdminRoute() {
  const { tenantSlug = '' } = useParams();
  return <RequireAdmin><LaunchDataBoundary tenant={tenantSlug}><AdminLayout key={tenantSlug} /></LaunchDataBoundary></RequireAdmin>;
}

export function AdminLayout() {
  const { tenantSlug = '' } = useParams();
  const { pathname } = useLocation();
  useApplyParishTheme(tenantSlug);
  const parish = usePublicTenant(tenantSlug, { retry: false });
  const commercial = useCommercialStatus(tenantSlug);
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

  return <>
    <div className="admin-workspace min-h-dvh min-w-0 bg-canvas text-ink lg:pl-[var(--admin-sidebar-width)]">
      <AdminHeader
        parishName={parish.data?.name}
        privatePreview={commercial.data?.published === false}
        publicHref={publicParishRootPath(tenantSlug)}
        parishDataHref={`${base}/paroquia/dados`}
        onboardingHref={launchMode ? undefined : `${base}/boas-vindas`}
        subscriptionHref={launchMode && !freemiumEnabled ? undefined : `${base}/assinatura`}
        onSignOut={localAdminAccess ? undefined : () => void signOut()}
        signingOut={status === "pending"}
      />
      <AdminDesktopNavigation />
      {status === "error" && <p role="alert" className="m-0 border-b border-line px-4 py-2 text-sm text-danger">Não foi possível sair. Tente novamente.</p>}
      {parish.isError && !parish.data && !/TENANT_NOT_FOUND|404|Paróquia não encontrada/i.test(`${parish.error && typeof parish.error === "object" && "code" in parish.error ? String(parish.error.code) : ""} ${parish.error instanceof Error ? parish.error.message : ""}`) && <div className="flex flex-wrap items-center gap-x-3 border-b border-line px-5 py-1 text-sm">
        <p className="m-0 text-danger" role="alert">Não foi possível carregar os dados da paróquia.</p>
        <button type="button" className="min-h-11 font-semibold text-primary underline" onClick={() => void parish.refetch()}>Tentar novamente</button>
      </div>}
      {!localAdminAccess && (!launchMode || freemiumEnabled) && <SubscriptionBanner />}
      <main id="admin-main" tabIndex={-1} className="@container/admin m-0 min-w-0 max-w-none p-0 pb-[var(--admin-nav-offset)] focus:outline-none"><Suspense fallback={<RouteLoading />}><Outlet /></Suspense></main>
      <div data-admin-navigation className="lg:hidden"><BottomNavigation variant="public" label="Navegação principal" items={adminNavigation.map(({label,path,icon,items}) => {
        const href = path ? `${base}/${path}` : base;
        const owns = (sectionItems: { path: string }[]) => sectionItems.some(item => {
          const subHref = `${base}/${item.path}`;
          return pathname === subHref || pathname.startsWith(`${subHref}/`);
        });
        const claimedElsewhere = adminNavigation.some(other => other.label !== label && owns(other.items));
        const active = !path
          ? pathname === base || pathname === `${base}/`
          : owns(items) || (!claimedElsewhere && (pathname === href || pathname.startsWith(`${href}/`)));
        return { label, icon, href, end: !path, active };
      })} /></div>
    </div>
    <AppToaster />
  </>;
}
