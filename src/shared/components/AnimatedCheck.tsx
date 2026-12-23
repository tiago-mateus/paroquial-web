import { classNames } from "../lib/classNames";

/** Marca de concluído em SVG: o traço se desenha ao aparecer. Sem dependências; respeita prefers-reduced-motion pelo CSS global. */
export function AnimatedCheck({ size = 16, strokeWidth = 2.75, className, delay = 0 }: { size?: number; strokeWidth?: number; className?: string; /** Atraso em ms, para animar vários em sequência. */ delay?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={classNames("shrink-0", className)}>
      <path d="M5 12.5 9.5 17 19 7.5" pathLength={1} strokeDasharray={1} className="animate-check-draw" style={delay ? { animationDelay: `${60 + delay}ms` } : undefined} />
    </svg>
  );
}
