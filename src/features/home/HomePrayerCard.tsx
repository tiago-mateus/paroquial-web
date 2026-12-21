import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PrayingHandsIcon } from "../../shared/components/PrayingHandsIcon";
import { usePrayerAttention } from "./usePrayerAttention";
import "./home-prayer-card.css";

export function HomePrayerCard({ href }: { href: string }) {
  const { card, swaying, stop } = usePrayerAttention();

  return (
    <Link
      ref={card}
      to={href}
      className="home-prayer-card grid min-h-16 min-w-0 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-2xl border border-line px-3.5 py-2 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:min-h-[76px] sm:grid-cols-[48px_minmax(0,1fr)_auto] sm:gap-3 sm:px-4 sm:py-3.5"
      data-swaying={swaying ? "true" : undefined}
      onPointerDown={stop}
      onFocus={stop}
      onClick={stop}
    >
      <span className="home-prayer-card__icon grid size-11 place-items-center rounded-xl text-primary sm:size-12" aria-hidden="true">
        <PrayingHandsIcon size={22} />
      </span>
      <span className="grid min-w-0 gap-0.5 [overflow-wrap:anywhere]">
        <span className="home-prayer-card__title text-sm font-bold leading-tight">Intenções de oração</span>
        <span className="home-prayer-card__subtitle text-xs font-normal leading-5">Deixe seu pedido ou reze com a comunidade</span>
      </span>
      <ChevronRight size={17} strokeWidth={1.75} aria-hidden="true" className="text-muted" />
    </Link>
  );
}
