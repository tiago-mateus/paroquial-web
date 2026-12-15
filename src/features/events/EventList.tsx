import type { ReactNode } from "react";

export function EventList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className="m-0 grid min-w-0 list-none gap-2 p-0 [&>li]:min-w-0 [&>li]:overflow-hidden [&>li]:rounded-xl [&>li]:bg-surface">
      {children}
    </ul>
  );
}
