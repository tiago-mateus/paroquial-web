import { demoMode, freemiumEnabled, integratedTenant, launchMode, localAdminAccess } from '../../shared/launchMode';
import { needsLaunchMocks } from '../../shared/lib/needsLaunchMocks';
import { publicParishRootPath } from '../../shared/lib/publicParishRoutes';
import { Clock, ExternalLink, MapPin, Plus, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSession } from '../auth/auth.api';
import { formatWallDate, wallClockNow, wallDateKey } from '../../shared/lib/parishTime';
import { useNow } from '../events/useNow';
import { AdminPage, AdminPageContent } from './AdminPage';
import { AdminLoadingState } from './AdminStates';
import { buildAgendaOverview, type OverviewEvent } from './dashboard/agendaOverview';
import { dashboardEventHref } from './dashboard/dashboardLinks';
import { buildParishStatus } from './dashboard/parishStatus';
import { AttentionItem, SiteStatusCard } from './dashboard/SiteStatusCard';
import { TodayAgenda, UpcomingAgenda } from './dashboard/TodayAgenda';
import { DASHBOARD_DAYS, useDashboardData } from './dashboard/useDashboardData';
import { readDismissed, remember } from './dashboard/activation';
import { FreePlanPanel } from './dashboard/FreePlanPanel';
import { DashboardAnalytics } from './dashboard/DashboardAnalytics';
import { DashboardSummary } from './dashboard/DashboardSummary';
import { DashboardCommunication } from './dashboard/DashboardCommunication';
import { useCommercialStatus } from './dashboard/useCommercialStatus';

function greetingFor(nowMs: number) {
  const hour = new Date(nowMs).getUTCHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatStartsIn(item: OverviewEvent, nowMs: number) {
  if (item.state === 'now') return 'Em andamento agora';
  if (item.allDay) return 'Acontece o dia inteiro';
  const diffMinutes = Math.max(1, Math.round((item.startMs - nowMs) / 60_000));
  if (diffMinutes < 60) return `Começa em ${diffMinutes}\u00A0min`;
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  return minutes ? `Começa em ${hours}\u00A0h\u00A0${minutes}\u00A0min` : `Começa em ${hours}\u00A0h`;
}

export function AdminDashboardPage() {
  const { tenantSlug = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const session = useQuery({ queryKey: ['session'], queryFn: getSession, enabled: freemiumEnabled, retry: false });
  const base = `/${tenantSlug}/admin`;
  const publicHref = publicParishRootPath(tenantSlug);
  const wallNowMs = wallClockNow(useNow());
  const todayKey = wallDateKey(wallNowMs);
  const data = useDashboardData(tenantSlug, todayKey);
  const { tenant, events, churches } = data;
  const commercial = useCommercialStatus(tenantSlug);
  const highlightsBlocked = commercial.data?.limits.highlights === 0;
  const canCreateHighlight = (!freemiumEnabled || commercial.isSuccess) && !highlightsBlocked;
  const loadingOverview = [tenant, events, churches, data.banners].some(query => query.isLoading);
  const overview = useMemo(() => buildAgendaOverview(events.data ?? [], wallNowMs), [events.data, wallNowMs]);
  const status = useMemo(
    () => buildParishStatus({ base, nowMs: wallNowMs, tenant: tenant.data, churches: churches.data, events: events.data }),
    [base, wallNowMs, tenant.data, churches.data, events.data],
  );
  const urgent = !events.isError ? status.items.find(item => item.priority === 'urgent') : undefined;
  const remainingStatus = { items: status.items.filter(item => item.id !== urgent?.id) };
  const agendaHref = `${base}/calendario?date=${todayKey}`;

  const todayLabel = formatWallDate(wallNowMs, { weekday: 'long', day: 'numeric', month: 'long' });
  const parishName = tenant.data?.name ?? 'sua paróquia';
  const todayCount = overview.today.length;
  const featuredEvent = useMemo(
    () =>
      overview.today.find(item => item.state === 'now')
      ?? overview.today.find(item => item.state === 'next')
      ?? overview.today.find(item => item.state === 'later' || item.state === 'allDay')
      ?? overview.upcoming[0],
    [overview],
  );
  const summaryLine = loadingOverview
    ? 'Carregando a programação e o status do site…'
    : todayCount
      ? `${todayCount} ${todayCount === 1 ? 'atividade' : 'atividades'} na agenda de hoje${urgent ? ' · 1 precisa de atenção' : '.'}`
      : 'Nenhuma atividade programada para hoje.';

  const [minimized, setMinimized] = useState(() => searchParams.get('inicio') !== 'onboarding' && readDismissed(tenantSlug));
  useEffect(() => {
    if (searchParams.get('inicio') !== 'onboarding') return;
    remember(tenantSlug, 'onboarding-dismissed', false);
    setMinimized(false);
    const next = new URLSearchParams(searchParams);
    next.delete('inicio');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, tenantSlug]);
  const [celebrate, setCelebrate] = useState(false);
  const draft = commercial.data && !commercial.data.published && !commercial.data.suspended;
  if (freemiumEnabled && commercial.isLoading) return <AdminLoadingState label="Carregando início…" variant="dashboard" />;
  const onboarding = <FreePlanPanel
    slug={tenantSlug}
    name={parishName}
    email={session.data?.user.email}
    data={commercial.data}
    minimized={minimized}
    onMinimize={setMinimized}
    celebrate={celebrate}
    onCelebrate={setCelebrate}
    hasChurch={churches.data?.some(church => church.tipo === "matriz")}
    hasChannel={data.links.data?.some(link => link.isActive !== false)}
    hasEvent={events.data?.length ? true : undefined}
  />;
  if ((draft && !minimized) || (celebrate && commercial.data?.published)) {
    return <AdminPage><AdminPageContent width="wide" className="gap-5 py-4 sm:py-6 xl:py-8">{onboarding}</AdminPageContent></AdminPage>;
  }
  const isEmptySetup = !loadingOverview && !featuredEvent && (churches.data?.length ?? 0) === 0;
  return (
    <AdminPage>
      <AdminPageContent width="wide" className="gap-5 pt-4 md:gap-6 md:pt-6">
        {draft && onboarding}
        {commercial.isError && !commercial.data && <div role="alert" className="rounded-xl border border-line bg-surface p-4">
          Não foi possível verificar o plano e a publicação. <button className="min-h-11 font-semibold text-primary underline" onClick={() => void commercial.refetch()}>Tentar novamente</button>
        </div>}
        {commercial.data?.suspended && onboarding}
        <section
          aria-labelledby="dashboard-hero-title"
          className="relative overflow-hidden rounded-2xl bg-ink p-5 text-white sm:p-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/35 blur-3xl"
          />
          <div
            className={`relative grid min-w-0 items-end gap-5 ${
              isEmptySetup ? '' : 'lg:grid-cols-[minmax(0,1.4fr)_minmax(18.5rem,1fr)] lg:gap-10'
            }`}
          >
            <div className="min-w-0">
              <p className="m-0 text-xs font-semibold uppercase tracking-[0.08em] text-white/65 first-letter:uppercase">
                {todayLabel}
              </p>
              <h1
                id="dashboard-hero-title"
                className="m-0 mt-2 text-balance font-display text-[1.65rem] font-medium leading-[1.12] tracking-[-0.02em] text-white [overflow-wrap:anywhere] sm:text-4xl"
              >
                {greetingFor(wallNowMs)}, {parishName}
              </h1>
              <p className="mb-0 mt-2 text-sm leading-6 text-white/75 tabular-nums sm:text-[15px]">
                {summaryLine}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  to={`${agendaHref}&action=new`}
                  className="inline-flex min-h-11 flex-1 touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:flex-none motion-reduce:transition-none"
                >
                  <Plus size={17} aria-hidden="true" />
                  Novo evento
                </Link>
                {canCreateHighlight ? (
                  <Link
                    to={`${base}/site/destaques?action=new`}
                    className="inline-flex min-h-11 flex-1 touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:flex-none motion-reduce:transition-none"
                  >
                    <Sparkles size={16} aria-hidden="true" />
                    Novo destaque
                  </Link>
                ) : null}
                <Link
                  to={publicHref}
                  className="hidden min-h-11 touch-manipulation items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:inline-flex motion-reduce:transition-none"
                >
                  {commercial.data?.published === false ? "Visualizar prévia" : "Ver site público"}
                  <ExternalLink size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>

            {!isEmptySetup ? (
              <div className="min-w-0 rounded-2xl bg-white/[0.08] p-4 backdrop-blur-[2px] sm:p-5">
                {loadingOverview ? (
                  <div className="space-y-2.5 motion-safe:animate-pulse" aria-hidden="true">
                    <span className="block h-3.5 w-28 rounded bg-white/15" />
                    <span className="block h-7 w-2/3 rounded bg-white/20" />
                    <span className="block h-4 w-1/2 rounded bg-white/15" />
                  </div>
                ) : featuredEvent ? (
                  <Link
                    to={dashboardEventHref(base, featuredEvent)}
                    className="group block touch-manipulation rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/70">
                        {featuredEvent.state === 'now'
                          ? 'Acontecendo agora'
                          : featuredEvent.dayKey === todayKey
                            ? 'Próxima celebração'
                            : 'Próximo compromisso'}
                      </span>
                      <span className="inline-flex min-h-6 shrink-0 items-center rounded-md bg-accent px-2 text-xs font-bold tabular-nums text-accent-ink">
                        {featuredEvent.dayKey === todayKey
                          ? featuredEvent.allDay ? 'Hoje' : `Hoje · ${featuredEvent.startLabel}`
                          : `${formatWallDate(featuredEvent.startMs, { day: 'numeric', month: 'short' }).replace('.', '')} · ${featuredEvent.allDay ? 'Dia todo' : featuredEvent.startLabel}`}
                      </span>
                    </div>
                    <p className="m-0 mt-2.5 font-display text-xl font-medium leading-snug text-white group-hover:underline [overflow-wrap:anywhere] sm:text-2xl">
                      {featuredEvent.event.title?.trim() || 'Sem título'}
                    </p>
                    <p className="m-0 mt-1 flex items-center gap-1.5 text-sm text-white/75">
                      <MapPin size={14} aria-hidden="true" className="shrink-0 text-white/60" />
                      <span className="min-w-0 truncate">{featuredEvent.event.location?.trim() || 'Local a definir'}</span>
                    </p>
                    {featuredEvent.dayKey === todayKey ? (
                      <p className="m-0 mt-3 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-xs font-medium text-white/75 tabular-nums">
                        <Clock size={13} aria-hidden="true" className="shrink-0 text-accent" />
                        {formatStartsIn(featuredEvent, wallNowMs)}
                      </p>
                    ) : null}
                  </Link>
                ) : (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/65">
                      Próxima celebração
                    </span>
                    <p className="m-0 mt-2 font-display text-xl font-medium text-white">Agenda livre</p>
                    <p className="m-0 mt-1 text-sm text-white/70">Adicione uma missa ou evento para os fiéis consultarem.</p>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </section>

        {commercial.data?.published && !commercial.data.suspended && onboarding}

        {loadingOverview ? (
          <AdminLoadingState label="Carregando início…" variant="dashboard" />
        ) : (
          <>
            {urgent ? (
              <section
                aria-label="Atenção à programação de hoje"
                className="rounded-2xl border border-warning/30 bg-accent/20 px-4 py-1"
              >
                <AttentionItem item={urgent} />
              </section>
            ) : null}

            <div className="grid min-w-0 items-start gap-5 @4xl/admin:grid-cols-[minmax(0,1.65fr)_minmax(19rem,1fr)] @4xl/admin:gap-6">
              <div className="grid min-w-0 gap-5 md:gap-6">
                <TodayAgenda
                  overview={overview}
                  wallNowMs={wallNowMs}
                  loading={events.isLoading}
                  error={events.isError}
                  onRetry={() => void events.refetch()}
                  agendaHref={agendaHref}
                  base={base}
                />
                <UpcomingAgenda
                  overview={overview}
                  base={base}
                  loading={events.isLoading}
                  error={events.isError}
                  onRetry={() => void events.refetch()}
                  days={DASHBOARD_DAYS}
                />
              </div>

              <aside aria-label="Resumo operacional" className="grid min-w-0 gap-5 md:gap-6 @4xl/admin:sticky @4xl/admin:top-5">
                <SiteStatusCard
                  status={remainingStatus}
                  prioritized={Boolean(urgent)}
                  loading={tenant.isLoading || events.isLoading || churches.isLoading}
                  errors={data.errors}
                  onRetry={data.retryAttention}
                  base={base}
                />
                {!highlightsBlocked ? <DashboardCommunication base={base} banners={data.banners} /> : null}
                {commercial.data?.plan !== 'free' ? <DashboardSummary base={base} data={data} /> : null}
              </aside>
            </div>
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
