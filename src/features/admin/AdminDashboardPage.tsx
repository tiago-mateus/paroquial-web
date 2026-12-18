import { demoMode, freemiumEnabled, integratedTenant, launchMode, localAdminAccess } from '../../shared/launchMode';
import { needsLaunchMocks } from '../../shared/lib/needsLaunchMocks';
import { Plus, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { wallClockNow, wallDateKey } from '../../shared/lib/parishTime';
import { useNow } from '../events/useNow';
import { AdminPage, AdminPageContent } from './AdminPage';
import { AdminPageHeader } from './AdminPageHeader';
import { AdminLoadingState } from './AdminStates';
import { buildAgendaOverview } from './dashboard/agendaOverview';
import { buildParishStatus } from './dashboard/parishStatus';
import { AttentionItem, SiteStatusCard } from './dashboard/SiteStatusCard';
import { TodayAgenda, UpcomingAgenda } from './dashboard/TodayAgenda';
import { DASHBOARD_DAYS, useDashboardData } from './dashboard/useDashboardData';
import { FreePlanPanel } from './dashboard/FreePlanPanel';
import { DashboardAnalytics } from './dashboard/DashboardAnalytics';
import { DashboardSummary } from './dashboard/DashboardSummary';
import { DashboardCommunication } from './dashboard/DashboardCommunication';
import { useCommercialStatus } from './dashboard/useCommercialStatus';

export function AdminDashboardPage() {
  const { tenantSlug = '' } = useParams();
  const base = `/${tenantSlug}/admin`;
  const wallNowMs = wallClockNow(useNow());
  const todayKey = wallDateKey(wallNowMs);
  const data = useDashboardData(tenantSlug, todayKey);
  const { tenant, events, churches } = data;
  const commercial = useCommercialStatus(tenantSlug);
  const highlightsBlocked = commercial.data?.limits.highlights === 0;
  const canCreateHighlight = (!freemiumEnabled || commercial.isSuccess) && !highlightsBlocked;
  const loadingOverview = [tenant, events, churches, data.banners].some(query => query.isLoading);
  const overview = useMemo(() => buildAgendaOverview(events.data ?? [], wallNowMs), [events.data, wallNowMs]);
  const status = useMemo(() => buildParishStatus({ base, nowMs: wallNowMs, tenant: tenant.data, churches: churches.data, events: events.data }), [base, wallNowMs, tenant.data, churches.data, events.data]);
  const urgent = !events.isError ? status.items.find(item => item.priority === 'urgent') : undefined;
  const remainingStatus = { items: status.items.filter(item => item.id !== urgent?.id) };
  const agendaHref = `${base}/calendario?date=${todayKey}`;

  return (
    <AdminPage
      header={
        <AdminPageHeader
          title="Início"
          description="Acompanhe a programação de hoje, pendências do site e acessos da comunidade."
          primaryAction={{
            kind: 'create',
            label: 'Novo evento',
            showMobileLabel: true,
            icon: Plus,
            href: `${agendaHref}&action=new`,
          }}
          secondaryAction={
            canCreateHighlight
              ? {
                  label: 'Novo destaque',
                  icon: Sparkles,
                  href: `${base}/site/destaques?action=new`,
                }
              : undefined
          }
        />
      }
    >
      <AdminPageContent width="wide" className="gap-6 md:gap-8">
        <FreePlanPanel slug={tenantSlug} data={commercial.data} hasChurch={churches.data ? churches.data.length > 0 : undefined} />
        {loadingOverview ? (
          <AdminLoadingState label="Carregando início…" variant="dashboard" />
        ) : (
          <>
            {urgent ? (
              <section aria-label="Atenção à programação de hoje" className="rounded-xl border border-warning/30 bg-accent/10 px-4">
                <AttentionItem item={urgent} />
              </section>
            ) : null}
            <div className="grid min-w-0 items-start gap-6 @4xl/admin:grid-cols-[minmax(0,1.8fr)_minmax(18rem,1fr)] @4xl/admin:gap-x-8 @4xl/admin:gap-y-10">
              <div className="min-w-0">
                <TodayAgenda overview={overview} wallNowMs={wallNowMs} loading={events.isLoading} error={events.isError} onRetry={() => void events.refetch()} agendaHref={agendaHref} base={base} />
              </div>
              <SiteStatusCard status={remainingStatus} prioritized={Boolean(urgent)} loading={tenant.isLoading || events.isLoading || churches.isLoading} errors={data.errors} onRetry={data.retryAttention} base={base} />
              <UpcomingAgenda overview={overview} base={base} loading={events.isLoading} error={events.isError} onRetry={() => void events.refetch()} days={DASHBOARD_DAYS} />
              {!highlightsBlocked && <DashboardCommunication base={base} banners={data.banners} />}
            </div>
            <DashboardSummary base={base} data={data} />
          </>
        )}
        <div hidden={loadingOverview}>
          <DashboardAnalytics tenant={tenantSlug} base={base} channels={data.links.data} />
        </div>
        {!loadingOverview && (demoMode || ((launchMode || localAdminAccess) && needsLaunchMocks(tenantSlug, integratedTenant))) ? (
          <p className="m-0 text-sm text-muted">Dados de demonstração</p>
        ) : null}
      </AdminPageContent>
    </AdminPage>
  );
}
