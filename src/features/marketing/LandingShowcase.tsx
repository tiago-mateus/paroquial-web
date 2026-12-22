import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Home,
  Link2,
  MapPin,
  Maximize2,
  Pause,
  Play,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { demoParishPath } from "./demoParish";

type ScreenshotItem = {
  src: string;
  desktopSrc?: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

type HeroScreenId = "inicio" | "agenda" | "igrejas" | "canais";
type AdminScreenId = "eventos" | "destaques";

const heroScreens: Record<
  HeroScreenId,
  ScreenshotItem & { label: string; icon: typeof Home }
> = {
  inicio: {
    label: "Início",
    icon: Home,
    src: "/marketing/screenshots/itaitinga-inicio-atual.png",
    desktopSrc: "/marketing/screenshots/itaitinga-inicio-desktop.png",
    width: 390,
    height: 844,
    alt: "Tela inicial da Paróquia Santo Antônio de Pádua em Itaitinga com Secretaria, Confissões, Evangelho do dia, intenções de oração e destaques",
    caption: "Página inicial atual · Paróquia Santo Antônio de Pádua (Itaitinga, CE)",
  },
  agenda: {
    label: "Agenda",
    icon: CalendarDays,
    src: "/marketing/screenshots/itaitinga-agenda-atual.png",
    desktopSrc: "/marketing/screenshots/itaitinga-agenda-desktop.png",
    width: 390,
    height: 844,
    alt: "Agenda de Itaitinga com o calendário semanal e horários de missas nas comunidades",
    caption: "Agenda pública atual · Paróquia Santo Antônio de Pádua (Itaitinga, CE)",
  },
  igrejas: {
    label: "Igrejas",
    icon: MapPin,
    src: "/marketing/screenshots/itaitinga-igrejas-atual.png",
    desktopSrc: "/marketing/screenshots/itaitinga-igrejas-desktop.png",
    width: 390,
    height: 844,
    alt: "Mapa atual das igrejas e capelas de Itaitinga com 7 locais cadastrados, marcadores da Matriz e botão Como chegar",
    caption: "Mapa de igrejas e capelas · Itaitinga, CE",
  },
  canais: {
    label: "Canais",
    icon: Link2,
    src: "/marketing/screenshots/itaitinga-canais-atual.png",
    desktopSrc: "/marketing/screenshots/itaitinga-canais-desktop.png",
    width: 390,
    height: 844,
    alt: "Página atual de canais oficiais da Paróquia Santo Antônio de Pádua com inscrições, YouTube, Instagram, Facebook e atalhos da paróquia",
    caption: "Canais oficiais atuais · Paróquia Santo Antônio de Pádua (Itaitinga, CE)",
  },
};

const adminScreens: Record<AdminScreenId, ScreenshotItem & { label: string; detail: string }> = {
  destaques: {
    label: "Destaques e festas",
    detail: "Nos planos Essencial e Pro, crie banners da Festa do Padroeiro, Dízimo e Catequese com prévia imediata para celular e computador.",
    src: "/marketing/screenshots/pascom-destaques.webp",
    width: 1260,
    height: 820,
    alt: "Editor real de destaques do Paroquial com prévia ao vivo para celular e desktop do banner Festa do Padroeiro",
    caption: "Editor de destaques · Prévia para celular e computador",
  },
  eventos: {
    label: "Agenda e missas",
    detail: "Cadastre missas, confissões e encontros recorrentes. A atualização aparece na hora para a comunidade.",
    src: "/marketing/screenshots/secretaria-evento.webp",
    width: 768,
    height: 846,
    alt: "Formulário real do painel administrativo editando o evento Terço dos Homens às 18h na Igreja Matriz",
    caption: "Painel da secretaria · Cadastro de missas, confissões e eventos",
  },
};

function ScreenshotLightbox({
  item,
  trigger,
  onClose,
}: {
  item: ScreenshotItem | null;
  trigger: HTMLElement | null;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!item) return;
    const restoreTarget = trigger ?? (document.activeElement as HTMLElement | null);
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      restoreTarget?.focus();
    };
  }, [item, trigger, onClose]);

  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      onClick={onClose}
      className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 overscroll-contain sm:p-6"
    >
      <div
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <p className="m-0 min-w-0 truncate text-sm font-bold text-ink">{item.caption}</p>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar imagem ampliada"
            className="inline-flex size-10 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-line bg-canvas text-ink transition-colors duration-150 hover:border-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-auto bg-[var(--color-stone)] p-3 sm:p-6">
          <picture>
            {item.desktopSrc && <source media="(min-width: 768px)" srcSet={item.desktopSrc} width={1440} height={900} />}
            <img
              src={item.src}
              alt={item.alt}
              width={item.width}
              height={item.height}
              className="mx-auto block h-auto max-h-[76dvh] w-auto max-w-full rounded-xl border border-line shadow-md object-contain"
            />
          </picture>
        </div>
      </div>
    </div>
  );
}

const heroTabIds = Object.keys(heroScreens) as HeroScreenId[];
const heroDescriptions: Record<HeroScreenId, string> = {
  inicio: "Informações da paróquia sempre atualizadas.",
  agenda: "Encontre os horários de missa em segundos.",
  igrejas: "Localize a Igreja Matriz e as capelas no mapa.",
  canais: "Acesse os contatos e canais oficiais em um só lugar.",
};

export function HeroPhonePreview() {
  const [tab, setTab] = useState<HeroScreenId>("inicio");
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  const [zoomState, setZoomState] = useState<{ item: ScreenshotItem; trigger: HTMLElement } | null>(null);
  const tabRefs = useRef<Partial<Record<HeroScreenId, HTMLButtonElement | null>>>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const tabIds = heroTabIds;
  const current = heroScreens[tab];
  const running = autoPlay && inView && pageVisible && !hovered && !focused && !zoomState && !reducedMotion;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      setInView(visible);
      if (visible) stage.setAttribute("data-entered", "true");
    }, { threshold: 0.35 });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(preference?.matches ?? false);
    const updateVisibility = () => setPageVisible(!document.hidden);
    preference?.addEventListener?.("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    updateVisibility();
    return () => {
      preference?.removeEventListener?.("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      setTab(prev => heroTabIds[(heroTabIds.indexOf(prev) + 1) % heroTabIds.length]);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [running, tab]);

  function selectTab(nextId: HeroScreenId, focus = false) {
    setAutoPlay(false);
    setTab(nextId);
    trackProductEvent("landing_demo_screen_selected", { area: "public", screen: nextId });
    if (focus) tabRefs.current[nextId]?.focus();
  }

  return (
    <>
      <div
        ref={stageRef}
        className="landing-hero-stage"
        onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={() => setHovered(false)}
        onFocusCapture={event => setFocused(!event.target.closest("[data-demo-playback]"))}
        onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      >
        <button
          type="button"
          onClick={(event) => {
            setAutoPlay(false);
            setZoomState({ item: current, trigger: event.currentTarget });
          }}
          aria-label={`Ampliar captura real da tela ${current.label}`}
          className="group relative z-1 block w-full touch-manipulation bg-transparent p-0 text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
          <div className="landing-agenda-device">
            <div className="landing-agenda-device-viewport">
              <div aria-hidden="true" className="landing-agenda-device-status">
                <span className="tabular-nums">9:41</span>
                <span className="landing-agenda-device-island" />
                <span className="flex items-center gap-1">
                  <svg width="11" height="8" viewBox="0 0 11 8" fill="currentColor">
                    <rect x="0" y="5" width="2" height="3" rx="0.5" />
                    <rect x="3" y="3.5" width="2" height="4.5" rx="0.5" />
                    <rect x="6" y="2" width="2" height="6" rx="0.5" />
                    <rect x="9" y="0" width="2" height="8" rx="0.5" />
                  </svg>
                  <svg width="16" height="8" viewBox="0 0 16 8" fill="none">
                    <rect x="0.5" y="0.5" width="13" height="7" rx="1.5" stroke="currentColor" strokeOpacity="0.45" />
                    <rect x="2" y="2" width="10" height="4" rx="0.75" fill="currentColor" />
                    <rect x="14.5" y="2.5" width="1.2" height="3" rx="0.4" fill="currentColor" fillOpacity="0.45" />
                  </svg>
                </span>
              </div>
              <div className="landing-agenda-device-screen">
                {tabIds.map((id) => {
                  const screen = heroScreens[id];
                  const isActive = tab === id;
                  return (
                    <img
                      key={id}
                      src={screen.src}
                      alt={isActive ? screen.alt : ""}
                      aria-hidden={!isActive}
                      data-active={isActive}
                      width={screen.width}
                      height={screen.height}
                      fetchPriority={id === "inicio" ? "high" : "low"}
                      decoding="async"
                    />
                  );
                })}
              </div>
              <div aria-hidden="true" className="landing-agenda-device-bottom">
                <span className="landing-agenda-device-home" />
              </div>
            </div>
          </div>
          <span className="sr-only">Ampliar tela</span>
        </button>

        <div
          role="tablist"
          aria-label="Telas reais do aplicativo"
          className="relative z-1 inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-xs"
        >
          {tabIds.map((id) => {
            const screen = heroScreens[id];
            const active = tab === id;
            return (
              <button
                key={id}
                ref={node => { tabRefs.current[id] = node; }}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => selectTab(id)}
                onKeyDown={event => {
                  const index = tabIds.indexOf(id);
                  if (event.key === "ArrowRight") {
                    event.preventDefault();
                    selectTab(tabIds[(index + 1) % tabIds.length], true);
                  } else if (event.key === "ArrowLeft") {
                    event.preventDefault();
                    selectTab(tabIds[(index - 1 + tabIds.length) % tabIds.length], true);
                  } else if (event.key === "Home") {
                    event.preventDefault();
                    selectTab(tabIds[0], true);
                  } else if (event.key === "End") {
                    event.preventDefault();
                    selectTab(tabIds[tabIds.length - 1], true);
                  }
                }}
                className={
                  "min-h-11 touch-manipulation rounded-full px-2.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-3.5 " +
                  (active
                    ? "bg-primary text-white"
                    : "text-muted hover:text-ink")
                }
              >
                {screen.label}
              </button>
            );
          })}
        </div>
        <div className="relative z-1 grid w-full max-w-76 gap-2 px-1 text-center">
          <p key={tab} className="landing-demo-caption m-0 min-h-10 text-sm font-semibold leading-5 text-primary" aria-live="off">
            {heroDescriptions[tab]}
          </p>
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              {tabIds.map((id, index) => <span key={id} className="landing-demo-progress" data-state={index < tabIds.indexOf(tab) ? "done" : id === tab ? "current" : "next"} data-running={id === tab && running}><span /></span>)}
            </div>
            {!reducedMotion && <button type="button" data-demo-playback aria-label={autoPlay ? "Pausar demonstração automática" : "Reproduzir demonstração automática"} onClick={() => setAutoPlay(value => !value)} className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">{autoPlay ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}</button>}
          </div>
        </div>
      </div>

      <ScreenshotLightbox
        item={zoomState?.item ?? null}
        trigger={zoomState?.trigger ?? null}
        onClose={() => setZoomState(null)}
      />
    </>
  );
}

export function DemoBentoGrid() {
  const [adminTab, setAdminTab] = useState<AdminScreenId>("eventos");
  const [zoomState, setZoomState] = useState<{ item: ScreenshotItem; trigger: HTMLElement } | null>(null);
  const currentAdmin = adminScreens[adminTab];

  return (
    <>
      {/* Split Editorial: Admin Panel */}
      <div className="mt-8 grid items-center gap-5 border-t border-line pt-8 lg:mt-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:pt-12">
        <div>
          <p className="mb-2 text-xs font-extrabold uppercase text-primary">
            Painel da secretaria e PASCOM
          </p>
          <h3 className="m-0 font-display text-3xl font-medium leading-tight text-balance text-ink md:text-4xl">
            A própria equipe mantém a página em dia.
          </h3>
          <p className="mb-6 mt-4 text-base leading-7 text-pretty text-muted">
            {currentAdmin.detail}
          </p>

          <div
            role="group"
            aria-label="Telas do painel administrativo"
            className="inline-flex rounded-xl border border-line bg-[var(--color-stone)] p-1"
          >
            {(Object.entries(adminScreens) as [AdminScreenId, (typeof adminScreens)[AdminScreenId]][]).map(
              ([id, item]) => {
                const active = adminTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => { setAdminTab(id); trackProductEvent("landing_demo_screen_selected", { area: "admin", screen: id }); }}
                    className={
                      "min-h-10 touch-manipulation rounded-lg px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
                      (active
                        ? "bg-primary text-white"
                        : "text-muted hover:text-ink")
                    }
                  >
                    {item.label}
                  </button>
                );
              },
            )}
          </div>

          <div className="mt-6">
            <Link
              to={demoParishPath("calendar")}
              aria-label="Abrir agenda de demonstração"
              className="landing-story-link"
            >
              Ver agenda publicada ao vivo <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={(event) => setZoomState({ item: currentAdmin, trigger: event.currentTarget })}
          aria-label={`Ampliar captura real de ${currentAdmin.label}`}
          className="group relative block w-full touch-manipulation overflow-hidden rounded-2xl border border-line bg-[var(--color-canvas)] p-2.5 text-left transition-colors duration-150 hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:p-3"
        >
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <img
              key={currentAdmin.src}
              src={currentAdmin.src}
              alt={currentAdmin.alt}
              width={currentAdmin.width}
              height={currentAdmin.height}
              loading="lazy"
              decoding="async"
              className="block max-h-[245px] w-full object-contain sm:max-h-[360px] lg:max-h-[520px]"
            />
          </div>
          <div className="mt-2 flex justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-ink">
              <Maximize2 size={12} aria-hidden="true" />
              Ampliar tela
            </span>
          </div>
        </button>
      </div>

      {/* Hairline feature strip: text and live links only. The screens are already shown above. */}
      <div className="mt-8 grid gap-3 border-t border-line pt-8 md:grid-cols-3 md:gap-8 lg:mt-14 lg:pt-12">
        {[
          {
            n: "01",
            title: "Matriz e capelas no mapa",
            text: "Cada comunidade fácil de encontrar, com botão de rota no GPS em um toque.",
            to: demoParishPath("churches"),
            link: "Explorar mapa ao vivo",
            label: "Abrir mapa de demonstração",
          },
          {
            n: "02",
            title: "Canais oficiais",
            text: "WhatsApp, YouTube, Instagram e dízimo num único link. Até 6 estilos nos planos pagos.",
            to: demoParishPath("links"),
            link: "Ver canais ao vivo",
            label: "Abrir canais de demonstração",
          },
          {
            n: "03",
            title: "Liturgia, confissões e métricas",
            text: "O fiel encontra a liturgia do dia e os horários de confissão. Nos planos pagos, a equipe acompanha os acessos.",
            to: demoParishPath("home"),
            link: "Abrir página completa",
            label: "Abrir página inicial de demonstração",
          },
        ].map((item) => (
          <article key={item.n} className="flex flex-col justify-between rounded-xl border border-line p-4 md:p-5">
            <div>
              <h3 className="mb-2 mt-2 font-display text-2xl font-medium text-balance text-ink">{item.title}</h3>
              <p className="mb-4 mt-0 text-sm leading-6 text-pretty text-muted">{item.text}</p>
            </div>
            <Link
              to={item.to}
              aria-label={item.label}
              className="inline-flex min-h-10 touch-manipulation items-center gap-1.5 text-sm font-extrabold text-primary hover:underline"
            >
              {item.link} <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>

      <ScreenshotLightbox
        item={zoomState?.item ?? null}
        trigger={zoomState?.trigger ?? null}
        onClose={() => setZoomState(null)}
      />
    </>
  );
}
