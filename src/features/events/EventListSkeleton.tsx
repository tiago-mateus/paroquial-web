import { EventList } from "./EventList";
import { SkeletonShape, SkeletonStatus } from "../../shared/components/PublicSkeleton";

export function EventListSkeleton({ count = 3, label = "Carregando eventos…" }: { count?: number; label?: string }) {
  return (
    <SkeletonStatus label={label}><EventListPlaceholder count={count} /></SkeletonStatus>
  );
}

export function EventListPlaceholder({ count }: { count: number }) {
  return (
    <EventList>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <div className="grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
            <div className="grid min-w-0 grid-rows-[1.5rem_1.25rem_1.25rem] items-center gap-1">
              <SkeletonShape className={`h-4 max-w-64 rounded ${index % 2 ? "w-2/3" : "w-4/5"}`} />
              <SkeletonShape className="h-3 w-16 rounded" />
              <SkeletonShape className="h-3 w-2/5 max-w-36 rounded" />
            </div>
            <SkeletonShape className="size-3 rounded" />
          </div>
        </li>
      ))}
    </EventList>
  );
}
