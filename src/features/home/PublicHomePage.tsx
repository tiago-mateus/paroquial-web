import { useCallback, useState } from "react";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, CalendarDays, ChevronRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getTenantBanners } from "../../shared/api/banners";
import { getTenantEvents, type CalendarEvent } from "../../shared/api/events";
import { getLiturgyDateKey, getTodayLiturgy } from "../../shared/api/liturgy";
import { usePublicTenant } from "../../shared/hooks/usePublicTenant";
import { usePublicChurches } from "../../shared/hooks/usePublicChurches";
import { parseWallClock, shiftDateKey, wallClockNow, wallDateKey } from "../../shared/lib/parishTime";
import { resolveParishCover } from "../../shared/lib/parishCover";
import { PublicEventDetails } from "../events/PublicEventDetails";
import { EventListPlaceholder, EventListSkeleton } from "../events/EventListSkeleton";
import { SectionHeading } from "../../shared/components/SectionHeading";
import { getBrazilianWhatsappHref } from "../../shared/lib/phone";
import { ErrorState } from "../../shared/components/PageState";
import { PublicPageCoverSkeleton } from "../../shared/components/PublicPageCover";
import { SkeletonShape, SkeletonStatus } from "../../shared/components/PublicSkeleton";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { getParishToday, getPublicEventsForDate } from "../calendar/calendar.utils";
import { getPublicEventDate } from "../events/event.utils";
import { useNow } from "../events/useNow";
import { HighlightSkeletonCard, HomeHighlights } from "./HomeHighlights";
import { DailyLiturgyCard, DailyLiturgyPlaceholder } from "./DailyLiturgyCard";
import { HomeHeader } from "./HomeHeader";
import { HomePrayerCard } from "./HomePrayerCard";
import { TodayEventsList } from "./TodayEventsList";
import "./home-highlights.css";

export function PublicHomePage() {
  const { tenantSlug = "" } = useParams();
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const closeEventDetails = useCallback(() => setSelectedEvent(null), []);
  const now = useNow();
  const today = getParishToday(now);
  const parishNow = wallClockNow(now);
  const todayKey = wallDateKey(parishNow);
  const rangeEndKey = shiftDateKey(todayKey, 7);
  const tenantQuery = usePublicTenant(tenantSlug);
  const bannersQuery = useQuery({
    queryKey: ["banners", tenantSlug],
    queryFn: () => getTenantBanners(tenantSlug),
    enabled: Boolean(tenantSlug),
  });
  const churchesQuery = usePublicChurches(tenantSlug, { retry: false });
  const eventsQuery = useQuery({
    queryKey: ["events", tenantSlug, todayKey, rangeEndKey],
    queryFn: () => getTenantEvents(tenantSlug, todayKey, rangeEndKey),
    enabled: Boolean(tenantSlug),
  });
  const liturgyQuery = useQuery({
    queryKey: ["liturgy", getLiturgyDateKey()],
    queryFn: getTodayLiturgy,
    refetchInterval: 60_000,
  });
  useDocumentTitle("Início", tenantQuery.data?.name);

  if (tenantQuery.isLoading) return <HomeSkeleton />;

  if (tenantQuery.isError || !tenantQuery.data) {
    return (
      <main className="grid min-h-dvh max-w-none place-items-center bg-white p-6 text-center text-ink">
        <ErrorState title="Paróquia não encontrada" description="Confira o endereço acessado ou tente novamente." />
      </main>
    );
  }

  const tenant = tenantQuery.data;
  const cityLabel = [tenant.cidade, tenant.estado].filter(Boolean).join(" · ");
  const contactValue = tenant.telefone;
  const contactHref = getBrazilianWhatsappHref(contactValue);
  const linksHref = publicParishPath("links", tenantSlug);
  const agendaHref = publicParishPath("calendar", tenantSlug);
  const events = eventsQuery.data ?? [];
  const todayEvents = getPublicEventsForDate(events, todayKey);
  const nextEvent = events.filter(event => (getPublicEventDate(event.start) ?? "") > todayKey)
    .sort((a, b) => parseWallClock(a.start)! - parseWallClock(b.start)!)[0];
  const fallbackImageUrl = resolveParishCover({ churches: churchesQuery.data });

  return (
    <main className="min-h-dvh max-w-none bg-canvas p-0 text-ink">
      <HomeHeader
        tenantName={tenant.name}
        cidade={cityLabel}
        headerConfig={tenant.homeHeader}
        fallbackImageUrl={fallbackImageUrl}
        homeActions={tenant.homeActions}
        linksHref={linksHref}
        agendaHref={agendaHref}
        contactHref={contactHref}
        confessionSchedule={tenant.confessionSchedule}
      />

      <section className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="pb-8 pt-3.5 sm:pt-5">
          <div className="grid min-w-0 gap-4 sm:gap-6">
            <div className="home-highlight-shortcuts">
              {tenant.communityEnabled ? (
                <div className="home-highlight-shortcuts__pair">
                  <DailyLiturgyCard
                    reading={liturgyQuery.data}
                    status={liturgyQuery.isLoading ? "loading" : liturgyQuery.isError ? "error" : "ready"}
                  />
                  <HomePrayerCard href={publicParishPath("community", tenantSlug)} />
                </div>
              ) : (
                <DailyLiturgyCard
                  reading={liturgyQuery.data}
                  status={liturgyQuery.isLoading ? "loading" : liturgyQuery.isError ? "error" : "ready"}
                />
              )}
            </div>

            <div className="grid min-w-0 gap-5 lg:grid-cols-12 lg:items-start lg:gap-8">
              <div className="grid min-w-0 gap-2.5 lg:col-span-7">
                <HomeHighlights
                  banners={bannersQuery.data ?? []}
                  bannersLoading={bannersQuery.isLoading}
                  action={
                    <a
                      href="#today-agenda-title"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus"
                    >
                      <CalendarDays size={15} aria-hidden="true" />
                      {todayEvents.length > 0
                        ? `Horários · ${todayEvents.length} ${todayEvents.length === 1 ? "evento hoje" : "eventos hoje"}`
                        : "Horários e celebrações"}
                      <ArrowDown size={14} aria-hidden="true" />
                    </a>
                  }
                />
                {bannersQuery.isError ? (
                  <div>
                    <p className="m-0 text-base text-muted">Não foi possível carregar os avisos da comunidade.</p>
                    <button type="button" onClick={() => void bannersQuery.refetch()} className="mt-1 min-h-11 rounded-lg text-sm font-semibold text-primary">
                      Tentar novamente
                    </button>
                  </div>
                ) : null}
              </div>

              <section className="grid min-w-0 gap-3 lg:col-span-5" aria-labelledby="today-agenda-title">
                <SectionHeading
                  id="today-agenda-title"
                  title="Agenda de hoje"
                  description={<span className="font-medium leading-5">{formatDateLong(today)}</span>}
                  className="scroll-mt-5 flex-wrap items-start gap-x-2 gap-y-1 [&_h2]:scroll-mt-5"
                  action={
                    <Link
                      to={agendaHref}
                      className="group -mr-2 inline-flex min-h-11 flex-none touch-manipulation items-center gap-0.5 rounded-lg px-2 text-sm font-semibold text-primary transition-colors duration-150 hover:bg-selection active:bg-selection focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
                    >
                      Ver agenda
                      <ChevronRight
                        aria-hidden="true"
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                        size={15}
                      />
                    </Link>
                  }
                />

                {eventsQuery.isLoading ? (
                  <EventListSkeleton count={2} label="Carregando agenda…" />
                ) : eventsQuery.isError ? (
                  <ErrorState title="Não foi possível carregar a agenda" description="Tente novamente em instantes." />
                ) : (
                  <TodayEventsList events={todayEvents} nextEvent={nextEvent} agendaHref={agendaHref} onSelect={setSelectedEvent} />
                )}
              </section>
            </div>
          </div>
        </div>
      </section>
      <PublicEventDetails event={selectedEvent} onClose={closeEventDetails} tenantSlug={tenantSlug} locationContext={[tenantQuery.data.name, tenantQuery.data.cidade, tenantQuery.data.estado].filter(Boolean).join(", ")} />
    </main>
  );
}

function HomeSkeleton() {
  return (
    <main className="min-h-dvh max-w-none bg-canvas p-0 text-ink">
      <SkeletonStatus label="Preparando a sua paróquia…">
        <PublicPageCoverSkeleton variant="home" />
        <div className="mx-auto grid max-w-6xl gap-4 px-5 pb-12 pt-5 sm:gap-8 sm:px-6 sm:pt-8">
          <div className="grid gap-3">
            <SkeletonShape className="h-7 w-32 rounded-md sm:h-8" />
            <DailyLiturgyPlaceholder />
            <div className="flex"><HighlightSkeletonCard /></div>
          </div>
          <div className="grid gap-3">
            <SkeletonShape className="h-7 w-40 rounded-md sm:h-8" />
            <EventListPlaceholder count={2} />
          </div>
        </div>
      </SkeletonStatus>
    </main>
  );
}

function formatDateLong(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(date).replace(".", "");
}
