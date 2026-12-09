import type { ReactNode } from "react";

export function EventList({ children, label, spacedOnMobile = false }: { children: ReactNode; label?: string; spacedOnMobile?: boolean }) {
  return (
    <ul aria-label={label} className={`m-0 list-none divide-line p-0 ${spacedOnMobile ? "grid gap-2 sm:block sm:divide-y" : "divide-y"}`}>
      {children}
    </ul>
  );
}
