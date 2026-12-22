import { useEffect, type RefObject } from "react";

export function useLandingScrollReveal(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.15) continue;
        entry.target.setAttribute("data-revealed", "true");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15 });

    section.querySelectorAll(".landing-reveal").forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, [sectionRef]);
}
