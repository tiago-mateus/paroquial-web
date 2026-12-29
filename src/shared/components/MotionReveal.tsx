import { useEffect, useState, type ReactNode } from "react";
import { classNames } from "../lib/classNames";

type MotionRevealProps = {
  open: boolean;
  /** Permite overflow-visible somente depois da expansão concluir ou ao interagir, evitando clipping de dropdowns sem quebrar a animação. */
  allowOverflow?: boolean;
  className?: string;
  children: ReactNode;
};

export function MotionReveal({
  open,
  allowOverflow = false,
  className,
  children,
}: MotionRevealProps) {
  const [settled, setSettled] = useState(open && allowOverflow);

  if ((!open || !allowOverflow) && settled) {
    setSettled(false);
  }

  useEffect(() => {
    if (!open || !allowOverflow || settled) return;
    const timer = window.setTimeout(() => setSettled(true), 500);
    return () => window.clearTimeout(timer);
  }, [open, allowOverflow, settled]);

  const unlockOverflow = () => {
    if (open && allowOverflow && !settled) setSettled(true);
  };

  return (
    <div
      inert={!open || undefined}
      aria-hidden={!open || undefined}
      onTransitionEnd={(event) => {
        if (
          open &&
          allowOverflow &&
          event.target === event.currentTarget &&
          event.propertyName === "grid-template-rows"
        ) {
          setSettled(true);
        }
      }}
      onFocusCapture={unlockOverflow}
      onPointerDownCapture={unlockOverflow}
      className={classNames(
        "grid min-w-0 transition-[grid-template-rows,opacity] duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
        open && allowOverflow && "relative z-10 focus-within:z-20 has-[[aria-expanded=true]]:z-30",
        open ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0",
        className,
      )}
    >
      <div className={classNames("min-h-0 min-w-0", open && allowOverflow && settled ? "overflow-visible" : "overflow-hidden")}>
        {children}
      </div>
    </div>
  );
}
