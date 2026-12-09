import { EventList } from "./EventList";
import { SkeletonShape, SkeletonStatus } from "../../shared/components/PublicSkeleton";

export function EventListSkeleton({ count = 3, label = "Carregando eventos…", spacedOnMobile = false }: { count?: number; label?: string; spacedOnMobile?: boolean }) {
  return (
    <SkeletonStatus label={label}><EventListPlaceholder count={count} spacedOnMobile={spacedOnMobile} /></SkeletonStatus>
  );
}

export function EventListPlaceholder({ count, spacedOnMobile = false }: { count: number; spacedOnMobile?: boolean }) {
  return (
      <EventList spacedOnMobile={spacedOnMobile}>
        {Array.from({ length: count }, (_, index) => (
          <li key={index}>
            <div className="grid min-h-16 grid-cols-[3rem_minmax(0,1fr)_1rem] items-start gap-2 px-1 py-2 sm:gap-4 sm:px-2">
              <SkeletonShape className="mt-1 h-4 w-full rounded-lg" />
              <div className="min-w-0 space-y-2.5 pt-1">
                <SkeletonShape className={`h-4 max-w-64 rounded ${index % 2 ? "w-2/3" : "w-4/5"}`} />
                <SkeletonShape className="h-3 w-2/5 max-w-36 rounded" />
              </div>
              <SkeletonShape className="mt-2 size-3 rounded" />
            </div>
          </li>
        ))}
      </EventList>
  );
}
