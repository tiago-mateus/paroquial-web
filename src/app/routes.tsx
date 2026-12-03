import { CalendarDays, Home, Link2 } from 'lucide-react';
import { ChurchIcon } from '../features/churches/ChurchIcon';
import { Suspense, useEffect, useRef } from 'react';
import { registerPageView } from '../shared/api/analytics';
import { usePublicTenant } from '../shared/hooks/usePublicTenant';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { BottomNavigation } from '../shared/components/BottomNavigation';
import { LaunchDataBoundary } from './LaunchDataBoundary';
import { RouteLoading } from './RouteLoading';
import { useApplyParishTheme } from '../shared/theme/parishTheme';
import { matchPublicParishPage, publicParishPath, type PublicParishPage } from '../shared/lib/publicParishRoutes';

export function LegacyPublicParishRedirect({ page }: { page: PublicParishPage }) {
  const { tenantSlug = '' } = useParams();
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: publicParishPath(page, tenantSlug), search, hash }} />;
}

export function PublicLayout() {
  const { tenantSlug = '' } = useParams();
  return <LaunchDataBoundary tenant={tenantSlug}><PublicShell key={tenantSlug} /></LaunchDataBoundary>;
}

function PublicShell() {
  const { tenantSlug = '' } = useParams();
  useApplyParishTheme(tenantSlug);
  const page = matchPublicParishPage(useLocation().pathname);
  const tenant = usePublicTenant(tenantSlug);
  const previousView = useRef<string | null>(null);
  useEffect(() => {
    if (!page || !tenant.isSuccess) {
      previousView.current = null;
      return;
    }
    const key = tenantSlug + ':' + page;
    if (previousView.current === key) return;
    previousView.current = key;
    void registerPageView(tenantSlug, page).catch(() => undefined);
  }, [page, tenant.isSuccess, tenantSlug]);

  return <div data-public-shell className="app-shell min-h-dvh bg-canvas pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] text-ink public-home-theme">
    <Suspense fallback={<RouteLoading standalone />}><Outlet /></Suspense>
    <BottomNavigation variant="public" label="Navegação principal da paróquia" items={[
      {label:'Início',href:publicParishPath('home', tenantSlug),icon:Home},
      {label:'Agenda',href:publicParishPath('calendar', tenantSlug),icon:CalendarDays},
      {label:'Igrejas',href:publicParishPath('churches', tenantSlug),icon:ChurchIcon},
      {label:'Links',href:publicParishPath('links', tenantSlug),icon:Link2,end:true},
    ]} />
  </div>;
}
