import { useEffect, useRef, useState } from "react";

const SWAY_INTERVAL = 10_000;
const SWAY_DURATION = 450;
const MAX_SWAYS = 2;
const VISIBLE_FRACTION = 0.5;

export function usePrayerAttention() {
  const card = useRef<HTMLAnchorElement>(null);
  const [swaying, setSwaying] = useState(false);
  const swayCount = useRef(0);
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    if (interacted || !card.current || typeof IntersectionObserver === "undefined" || typeof window.matchMedia !== "function") return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let timer: number | undefined;
    const canAnimate = () => inView && document.visibilityState === "visible" && !preference.matches;

    const scheduleSway = (delay: number) => {
      if (!canAnimate() || swayCount.current >= MAX_SWAYS) return;
      timer = window.setTimeout(() => {
        if (!canAnimate()) return;
        swayCount.current += 1;
        setSwaying(true);
        timer = window.setTimeout(() => {
          setSwaying(false);
          scheduleSway(SWAY_INTERVAL - SWAY_DURATION);
        }, SWAY_DURATION);
      }, delay);
    };

    const sync = () => {
      window.clearTimeout(timer);
      setSwaying(false);
      scheduleSway(swayCount.current === 0 ? 0 : SWAY_INTERVAL);
    };

    const observer = new IntersectionObserver((entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      const next = entry.isIntersecting && entry.intersectionRatio >= VISIBLE_FRACTION;
      if (next !== inView) {
        inView = next;
        sync();
      }
    }, { threshold: VISIBLE_FRACTION });

    observer.observe(card.current);
    document.addEventListener("visibilitychange", sync);
    preference.addEventListener?.("change", sync);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      preference.removeEventListener?.("change", sync);
    };
  }, [interacted]);

  return { card, swaying: swaying && !interacted, stop: () => setInteracted(true) };
}
