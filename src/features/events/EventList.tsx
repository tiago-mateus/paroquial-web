import type { ReactNode } from "react";

export function EventList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul
      aria-label={label}
      className="m-0 grid min-w-0 list-none divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface p-0 [&>li]:min-w-0"
    >
      {children}
    </ul>
  );
}
