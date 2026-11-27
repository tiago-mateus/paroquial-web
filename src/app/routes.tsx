import { CalendarDays, Home, Link2 } from 'lucide-react';
import { ChurchIcon } from '../features/churches/ChurchIcon';
import { useEffect, useRef } from 'react';
import { registerPageView, type PublicPage } from '../shared/api/analytics';
import { usePublicTenant } from '../shared/hooks/usePublicTenant';
import { Outlet, useMatch, useParams } from 'react-router-dom';
import { BottomNavigation } from '../shared/components/BottomNavigation';
import { prepareChurchMap } from '../features/churches/churchMapLoading';
import { useApplyParishTheme } from '../shared/theme/parishTheme';

export function PublicLayout() {
  const { tenantSlug = '' } = useParams();
  useApplyParishTheme(tenantSlug);
  const base = `/${tenantSlug}`;
  const isHome = Boolean(useMatch('/:tenantSlug'));
  const isCalendar = Boolean(useMatch('/:tenantSlug/calendario'));
  const isChurches = Boolean(useMatch('/:tenantSlug/igrejas'));
  const isLinks = Boolean(useMatch('/:tenantSlug/links'));
  const page: PublicPage | null = isHome ? 'home' : isCalendar ? 'calendar' : isChurches ? 'churches' : isLinks ? 'links' : null;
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

  return <div className={`app-shell min-h-dvh bg-canvas pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] text-ink ${isHome || isCalendar || isChurches || isLinks ? 'public-home-theme' : ''}`}>
    <Outlet />
    <BottomNavigation variant="public" label="Navegação principal da paróquia" items={[
      {label:'Início',href:base,icon:Home,end:true},
      {label:'Agenda',href:`${base}/calendario`,icon:CalendarDays},
      {label:'Igrejas',href:`${base}/igrejas`,icon:ChurchIcon,onIntent:prepareChurchMap},
      {label:'Links',href:`${base}/links`,icon:Link2},
    ]} />
  </div>;
}
