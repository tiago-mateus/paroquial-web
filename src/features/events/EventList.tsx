import type { ReactNode } from "react";

export function EventList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className="m-0 list-none divide-y divide-line p-0">
      {children}
    </ul>
  );
}
