import { useQuery } from '@tanstack/react-query';
import { getTenant } from '../../../shared/api/tenants';
import { getTenantChurches } from '../../../shared/api/churches';
import { getAdminTenantEvents } from '../../../shared/api/events';
import { getTenantBanners } from '../../../shared/api/banners';
import { getAdminTenantLinks } from '../../../shared/api/links';
import { shiftDateKey } from '../../../shared/lib/parishTime';

export const DASHBOARD_DAYS = 7;

/** Reuses each feature's cache. The 30-second clock never triggers a data request. */
export function useDashboardData(slug: string, todayKey: string) {
  const enabled = Boolean(slug);
  const start = shiftDateKey(todayKey, -1);
  const end = shiftDateKey(todayKey, DASHBOARD_DAYS);
  const tenant = useQuery({ queryKey: ['tenant', slug], queryFn: () => getTenant(slug), enabled });
  const events = useQuery({ queryKey: ['admin', 'events', slug, start, end], queryFn: () => getAdminTenantEvents(slug, start, end), enabled });
  const churches = useQuery({ queryKey: ['churches', slug], queryFn: () => getTenantChurches(slug), enabled, retry: false });
  const banners = useQuery({ queryKey: ['banners', slug], queryFn: () => getTenantBanners(slug), enabled, retry: false });
  const links = useQuery({ queryKey: ['admin', 'links', slug], queryFn: () => getAdminTenantLinks(slug), enabled, retry: false });
  const errors = [tenant.isError ? 'dados da paróquia' : '', events.isError ? 'agenda' : '', churches.isError ? 'igrejas' : ''].filter(Boolean);
  const retryAttention = () => {
    if (tenant.isError) void tenant.refetch();
    if (events.isError) void events.refetch();
    if (churches.isError) void churches.refetch();
  };
  return { tenant, events, churches, banners, links, errors, retryAttention };
}
