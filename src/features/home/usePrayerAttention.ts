import { useEffect, useRef, useState } from "react";

const ENTER_DELAY = 4_000;
const REPEAT_DELAY = 27_000;
const BREATH_DURATION = 2_000;
const MAX_BREATHS = 3;
const VISIBLE_FRACTION = 0.5;

export function usePrayerAttention() {
  const card = useRef<HTMLAnchorElement>(null);
  const [breathing, setBreathing] = useState(false);
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    if (interacted || !card.current || typeof IntersectionObserver === "undefined" || typeof window.matchMedia !== "function") return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    let timer: number | undefined;
    let count = 0;
    let lastStarted: number | undefined;
    const canAnimate = () => inView && document.visibilityState === "visible" && !preference.matches;

    const schedule = (delay: number) => {
      if (!canAnimate() || count >= MAX_BREATHS) return;
      timer = window.setTimeout(() => {
        if (!canAnimate()) return;
        count += 1;
        lastStarted = Date.now();
        setBreathing(true);
        timer = window.setTimeout(() => {
          setBreathing(false);
          schedule(REPEAT_DELAY - BREATH_DURATION);
        }, BREATH_DURATION);
      }, delay);
    };

    const sync = () => {
      window.clearTimeout(timer);
      setBreathing(false);
      const untilRepeat = lastStarted === undefined ? 0 : REPEAT_DELAY - (Date.now() - lastStarted);
      schedule(Math.max(ENTER_DELAY, untilRepeat));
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

  return { card, breathing: breathing && !interacted, stop: () => setInteracted(true) };
}
