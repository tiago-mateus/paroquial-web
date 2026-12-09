import type { ReactNode } from "react";

export function EventList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className="m-0 grid list-none gap-2 p-0">
      {children}
    </ul>
  );
}
