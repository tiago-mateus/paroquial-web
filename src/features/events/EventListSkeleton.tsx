import { eventRowGeometry } from "./eventListStyles";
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
          <div className={`${eventRowGeometry} border border-line bg-surface`}>
            <span className="col-start-1 row-start-1 row-span-2 flex items-center border-r border-line">
              <SkeletonShape className="h-3 w-8 rounded" />
            </span>
            <SkeletonShape className="col-start-2 row-start-1 h-4 w-3/4 max-w-48 self-end rounded" />
            <SkeletonShape className="col-start-2 row-start-2 h-3 w-1/2 max-w-32 self-start rounded" />
            <SkeletonShape className="col-start-3 row-start-1 row-span-2 size-3 self-center rounded" />
          </div>
        </li>
      ))}
    </EventList>
  );
}
