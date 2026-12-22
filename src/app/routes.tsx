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
import { matchPublicParishPage, publicFormPath, publicParishPath, type PublicParishPage } from '../shared/lib/publicParishRoutes';

export function LegacyPublicParishRedirect({ page }: { page: PublicParishPage }) {
  const { tenantSlug = '' } = useParams();
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: publicParishPath(page, tenantSlug), search, hash }} />;
}

export function LegacyPublicFormRedirect() {
  const { tenantSlug = '', formSlug = '' } = useParams();
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: publicFormPath(tenantSlug, formSlug), search, hash }} />;
}

export function PublicLayout() {
  const { tenantSlug = '' } = useParams();
  return <LaunchDataBoundary tenant={tenantSlug}><PublicShell key={tenantSlug} /></LaunchDataBoundary>;
}

function PublicShell() {
  const { tenantSlug = '' } = useParams();
  useApplyParishTheme(tenantSlug);
  const { pathname, search } = useLocation();
  const page = matchPublicParishPage(pathname);
  const fromDemo = tenantSlug === 'sao-jose' && new URLSearchParams(search).get('origem') === 'demonstracao';
  const tenant = usePublicTenant(tenantSlug);
  const previousView = useRef<string | null>(null);
  useEffect(() => {
    if (new URLSearchParams(search).get("previa") === "painel") return;
    if (!page || page === "community" || !tenant.isSuccess) {
      previousView.current = null;
      return;
    }
    const key = tenantSlug + ':' + page;
    if (previousView.current === key) return;
    previousView.current = key;
    void registerPageView(tenantSlug, page).catch(() => undefined);
  }, [page, tenant.isSuccess, tenantSlug, search]);

  return <div data-public-shell className="app-shell min-h-dvh bg-canvas pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] text-ink public-home-theme">
    {fromDemo ? <div className="flex flex-wrap items-center justify-center gap-x-4 border-b border-line bg-surface px-4 text-sm">
      <span className="font-semibold">{page === 'calendar' ? 'Agenda de demonstração' : 'Página de demonstração'}</span>
      <a href="/#planos" className="inline-flex min-h-11 items-center font-semibold text-primary underline">Voltar aos planos do Paroquial</a>
    </div> : null}
    <Suspense fallback={<RouteLoading standalone />}><Outlet /></Suspense>
    <BottomNavigation variant="public" label="Navegação principal da paróquia" items={[
      {label:'Início',href:publicParishPath('home', tenantSlug),icon:Home,end:true},
      {label:'Agenda',href:publicParishPath('calendar', tenantSlug),icon:CalendarDays},
      {label:'Igrejas',href:publicParishPath('churches', tenantSlug),icon:ChurchIcon},
      {label:'Links',href:publicParishPath('links', tenantSlug),icon:Link2},
    ]} />
  </div>;
}
