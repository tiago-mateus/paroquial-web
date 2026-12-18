import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { PublicHomeBanner } from "../../shared/api/banners";
import type { LiturgicalReading } from "../../shared/api/liturgy";
import { HighlightContent } from "./HighlightContent";
import { IconButton } from "../../shared/components/IconButton";
import { SectionHeading } from "../../shared/components/SectionHeading";
import { SkeletonShape } from "../../shared/components/PublicSkeleton";
import { DailyLiturgyCard } from "./DailyLiturgyCard";
import "./home-highlights.css";

const ROTATION_INTERVAL = 6000;

export function HomeHighlights({ banners, bannersLoading = false, reading, readingStatus = "ready", includeLiturgy = false, afterLiturgy, titleId = "home-highlights-title", action }: {
  banners: PublicHomeBanner[];
  bannersLoading?: boolean;
  reading?: LiturgicalReading;
  readingStatus?: "loading" | "error" | "ready";
  includeLiturgy?: boolean;
  afterLiturgy?: ReactNode;
  titleId?: string;
  action?: ReactNode;
}) {
  const hasAnnouncements = banners.length > 0 || bannersLoading;
  if (!includeLiturgy && !hasAnnouncements) return null;
  return <section className="min-w-0" aria-labelledby={titleId}>
    <SectionHeading id={titleId} title="Destaques" className="mb-3 flex-wrap items-center gap-y-1" action={action} />
    <div className="grid min-w-0 gap-3">
      {includeLiturgy && (afterLiturgy ? (
        <div className="home-highlight-shortcuts">
          <div className="home-highlight-shortcuts__pair">
            <DailyLiturgyCard reading={reading} status={readingStatus} />
            {afterLiturgy}
          </div>
        </div>
      ) : <DailyLiturgyCard reading={reading} status={readingStatus} />)}
      {hasAnnouncements ? <AnnouncementCarousel banners={banners} loading={bannersLoading} /> : null}
    </div>
  </section>;
}

function AnnouncementCarousel({ banners, loading }: { banners: PublicHomeBanner[]; loading: boolean }) {
  const slides = banners.map((banner) => ({ id: `banner-${banner.id}`, titulo: banner.titulo, content: <HighlightContent banner={banner} variant="compact" /> }));
  const trackRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const activeIndex = Math.min(currentIndex, Math.max(0, slides.length - 1));

  const goToSlide = useCallback((index: number, instant = false) => {
    if (!slides.length) return;
    const targetIndex = (index + slides.length) % slides.length;
    const track = trackRef.current;
    const slide = track?.children[targetIndex] as HTMLElement | undefined;
    if (!track || !slide) return;
    setCurrentIndex(targetIndex);
    track.scrollTo?.({
      left: track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left,
      behavior: instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [slides.length]);

  useEffect(() => {
    if (paused || hovered || slides.length < 2) return;
    const timer = window.setInterval(() => {
      if (document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      goToSlide(activeIndex + 1);
    }, ROTATION_INTERVAL);
    return () => window.clearInterval(timer);
  }, [activeIndex, goToSlide, hovered, paused, slides.length]);

  const slideLayout = "flex min-w-0 basis-full shrink-0 snap-start snap-always flex-col overflow-hidden rounded-2xl";

  const selectSlide = (index: number) => {
    setPaused(true);
    goToSlide(index);
  };

  return (
    <section
      className="flex min-w-0 flex-col"
      aria-label="Comunicados da comunidade"
      aria-roledescription="carrossel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (!(event.target as HTMLElement).closest("[data-carousel-rotation]")) setPaused(true);
      }}
    >
      {loading ? <span className="sr-only" role="status">Carregando avisos da comunidade…</span> : null}
      <div
        ref={trackRef}
        aria-live={paused ? "polite" : "off"}
        className="relative flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onPointerDown={() => setPaused(true)}
        onScroll={(event) => {
          const track = event.currentTarget;
          const items = Array.from(track.children).slice(0, slides.length) as HTMLElement[];
          if (!items.length) return;
          const left = track.getBoundingClientRect().left;
          const nearest = items.reduce((closest, slide, index) => Math.abs(slide.getBoundingClientRect().left - left) < Math.abs(items[closest].getBoundingClientRect().left - left) ? index : closest, 0);
          setCurrentIndex(nearest);
        }}
      >
        {slides.map((slide, index) => (
          <article
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} de ${slides.length}: ${slide.titulo}`}
            onFocusCapture={() => goToSlide(index, true)}
            className={`${slideLayout} bg-surface`}
          >
            {slide.content}
          </article>
        ))}
        {loading ? <div aria-hidden="true" className={slideLayout}><HighlightSkeletonCard /></div> : null}
      </div>
      {slides.length > 1 ? (
        <div className="mt-1 flex items-center justify-center gap-1">
          <IconButton data-carousel-rotation label={paused ? "Retomar comunicados automáticos" : "Pausar comunicados automáticos"} icon={paused ? Play : Pause} iconSize={15} onClick={() => setPaused((value) => !value)} className="size-10 touch-manipulation rounded-lg text-muted hover:bg-selection hover:text-primary active:bg-selection motion-reduce:transition-none" />
          <div className="flex min-w-0 max-w-full items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Escolher comunicado">
            {slides.map((slide, index) => (
              <button key={slide.id} type="button" aria-label={`Exibir comunicado ${index + 1}: ${slide.titulo}`} aria-current={index === activeIndex ? "true" : undefined} onClick={() => selectSlide(index)} className="grid size-10 shrink-0 touch-manipulation place-items-center rounded-lg transition-colors hover:bg-selection/60 active:bg-selection focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none">
                <span aria-hidden="true" className={`h-1.5 rounded-full transition-colors motion-reduce:transition-none ${index === activeIndex ? "w-5 bg-primary" : "w-1.5 bg-muted/60"}`} />
              </button>
            ))}
          </div>
          <div className="hidden shrink-0 items-center sm:flex">
            <IconButton label="Exibir comunicado anterior" onClick={() => selectSlide(activeIndex - 1)} icon={ChevronLeft} iconSize={16} tone="primary" className="size-10 touch-manipulation rounded-lg text-muted hover:bg-selection hover:text-primary active:bg-selection motion-reduce:transition-none" />
            <IconButton label="Exibir próximo comunicado" onClick={() => selectSlide(activeIndex + 1)} icon={ChevronRight} iconSize={16} tone="primary" className="size-10 touch-manipulation rounded-lg text-muted hover:bg-selection hover:text-primary active:bg-selection motion-reduce:transition-none" />
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function HighlightSkeletonCard() {
  return (
    <div className="flex min-h-40 flex-1 flex-col justify-end gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
      <SkeletonShape className="h-6 w-2/3 max-w-60 rounded-md" />
      <SkeletonShape className="h-3.5 w-4/5 max-w-80 rounded" />
      <SkeletonShape className="mb-2 h-3.5 w-2/5 max-w-36 rounded" />
    </div>
  );
}
