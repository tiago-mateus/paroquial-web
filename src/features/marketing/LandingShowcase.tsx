import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Home,
  Link2,
  MapPin,
  Maximize2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { publicParishPath } from "../../shared/lib/publicParishRoutes";

const DEMO_SLUG = "paroquiaitaitinga";

type ScreenshotItem = {
  src: string;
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
    width: 390,
    height: 844,
    alt: "Tela inicial atual da Paróquia Santo Antônio de Pádua em Itaitinga com capa fotográfica, Secretaria, Confissões, Evangelho do dia, Mural de Orações e banner em destaque",
    caption: "Página inicial atual · Paróquia Santo Antônio de Pádua (Itaitinga, CE)",
  },
  agenda: {
    label: "Agenda",
    icon: CalendarDays,
    src: "/marketing/screenshots/itaitinga-agenda-atual.png",
    width: 390,
    height: 844,
    alt: "Tela atual da Agenda de Itaitinga no celular com calendário da semana e horários de missas na Matriz e capelas",
    caption: "Agenda pública atual · Paróquia Santo Antônio de Pádua (Itaitinga, CE)",
  },
  igrejas: {
    label: "Igrejas",
    icon: MapPin,
    src: "/marketing/screenshots/itaitinga-igrejas-atual.png",
    width: 390,
    height: 844,
    alt: "Mapa atual das igrejas e capelas de Itaitinga com 7 locais cadastrados, marcadores da Matriz e botão Como chegar",
    caption: "Mapa de igrejas e capelas · Itaitinga, CE",
  },
  canais: {
    label: "Canais",
    icon: Link2,
    src: "/marketing/screenshots/itaitinga-canais-atual.png",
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

  useEffect(() => {
    if (!item) return;
    const restoreTarget = trigger ?? (document.activeElement as HTMLElement | null);
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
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
          <img
            src={item.src}
            alt={item.alt}
            width={item.width}
            height={item.height}
            className="mx-auto block h-auto max-h-[76dvh] w-auto max-w-full rounded-xl border border-line shadow-md"
          />
        </div>
      </div>
    </div>
  );
}

export function HeroPhonePreview() {
  const [tab, setTab] = useState<HeroScreenId>("inicio");
  const [zoomState, setZoomState] = useState<{ item: ScreenshotItem; trigger: HTMLElement } | null>(null);
  const current = heroScreens[tab];

  return (
    <>
      <div className="landing-hero-stage">
        <button
          type="button"
          onClick={(event) => setZoomState({ item: current, trigger: event.currentTarget })}
          aria-label={`Ampliar captura real da tela ${current.label}`}
          className="group relative block w-full touch-manipulation bg-transparent p-0 text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
        >
          <div className="landing-agenda-device">
            <div className="landing-agenda-device-screen">
              <img
                key={current.src}
                src={current.src}
                alt={current.alt}
                width={current.width}
                height={current.height}
                fetchPriority={tab === "inicio" ? "high" : "auto"}
                decoding="async"
              />
            </div>
          </div>
          <span className="sr-only">Ampliar tela</span>
        </button>

        <div
          role="tablist"
          aria-label="Telas reais do aplicativo"
          className="grid w-full max-w-[19.5rem] grid-cols-4 gap-1 rounded-xl border border-white/15 bg-white/10 p-1 backdrop-blur-sm"
        >
          {(Object.entries(heroScreens) as [HeroScreenId, (typeof heroScreens)[HeroScreenId]][]).map(
            ([id, screen]) => {
              const Icon = screen.icon;
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(id)}
                  className={
                    "flex min-h-10 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 py-1 text-xs font-bold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] " +
                    (active
                      ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
                      : "text-white/75 hover:bg-white/10 hover:text-white")
                  }
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{screen.label}</span>
                </button>
              );
            },
          )}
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
  const [adminTab, setAdminTab] = useState<AdminScreenId>("destaques");
  const [zoomState, setZoomState] = useState<{ item: ScreenshotItem; trigger: HTMLElement } | null>(null);
  const currentAdmin = adminScreens[adminTab];

  return (
    <>
      {/* Split Editorial: Admin Panel */}
      <div className="mt-14 grid items-center gap-8 border-t border-line pt-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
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
                    onClick={() => setAdminTab(id)}
                    className={
                      "min-h-10 touch-manipulation rounded-lg px-4 text-sm font-bold transition-colors duration-150 " +
                      (active
                        ? "bg-[var(--color-obsidian)] text-[var(--color-ivory)]"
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
              to={publicParishPath("calendar", DEMO_SLUG) + "?origem=demonstracao"}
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
          className="group relative block w-full touch-manipulation overflow-hidden rounded-2xl border border-line bg-[var(--color-stone)] p-3 text-left transition-colors duration-150 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:p-4"
        >
          <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
            <img
              key={currentAdmin.src}
              src={currentAdmin.src}
              alt={currentAdmin.alt}
              width={currentAdmin.width}
              height={currentAdmin.height}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full"
            />
          </div>
          <div className="mt-2.5 flex justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-obsidian)] px-3 py-1.5 text-xs font-bold text-[var(--color-ivory)]">
              <Maximize2 size={12} aria-hidden="true" />
              Ampliar tela
            </span>
          </div>
        </button>
      </div>

      {/* Hairline feature strip: text and live links only. The screens are already shown above. */}
      <div className="mt-14 grid gap-8 border-t border-line pt-12 md:grid-cols-3 md:gap-10">
        {[
          {
            n: "01",
            title: "Matriz e capelas no mapa",
            text: "Cada comunidade fácil de encontrar, com botão de rota no GPS em um toque.",
            to: publicParishPath("churches", DEMO_SLUG),
            link: "Explorar mapa ao vivo",
            label: "Abrir mapa de demonstração",
          },
          {
            n: "02",
            title: "Canais oficiais e Pix sem taxas",
            text: "WhatsApp, YouTube, Instagram e dízimo em um único link com até 6 estilos visuais.",
            to: publicParishPath("links", DEMO_SLUG),
            link: "Ver canais ao vivo",
            label: "Abrir canais de demonstração",
          },
          {
            n: "03",
            title: "Liturgia, confissões e métricas",
            text: "O fiel encontra a liturgia do dia e os horários de confissão. A equipe acompanha os acessos pelo painel.",
            to: publicParishPath("home", DEMO_SLUG),
            link: "Abrir página completa",
            label: "Abrir página inicial de demonstração",
          },
        ].map((item) => (
          <article key={item.n} className="flex flex-col justify-between">
            <div>
              <span className="text-xs font-extrabold tabular-nums text-primary">{item.n}</span>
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
