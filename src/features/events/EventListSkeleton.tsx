import { agendaEventRowGeometry } from "./eventListStyles";
import { EventList } from "./EventList";
import { SkeletonShape, SkeletonStatus } from "../../shared/components/PublicSkeleton";

export function EventListSkeleton({ count = 3, label = "Carregando eventos…", layout = "stacked" }: { count?: number; label?: string; layout?: "stacked" | "agenda" }) {
  return (
    <SkeletonStatus label={label}><EventListPlaceholder count={count} layout={layout} /></SkeletonStatus>
  );
}

export function EventListPlaceholder({ count, layout = "stacked" }: { count: number; layout?: "stacked" | "agenda" }) {
  return (
    <EventList>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          {layout === "agenda" ? (
            <div className={`${agendaEventRowGeometry} border border-line bg-surface`}>
              <span className="col-start-1 row-start-1 row-span-2 flex items-center border-r border-line">
                <SkeletonShape className="h-3 w-8 rounded" />
              </span>
              <SkeletonShape className="col-start-2 row-start-1 h-4 w-3/4 max-w-48 self-end rounded" />
              <SkeletonShape className="col-start-2 row-start-2 h-3 w-1/2 max-w-32 self-start rounded" />
              <SkeletonShape className="col-start-3 row-start-1 row-span-2 size-3 self-center rounded" />
            </div>
          ) : <div className="grid grid-cols-[minmax(0,1fr)_1rem] items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
            <div className="grid min-w-0 grid-rows-[1.5rem_1.25rem_1.25rem] items-center gap-1">
              <SkeletonShape className={`h-4 max-w-64 rounded ${index % 2 ? "w-2/3" : "w-4/5"}`} />
              <SkeletonShape className="h-3 w-16 rounded" />
              <SkeletonShape className="h-3 w-2/5 max-w-36 rounded" />
            </div>
            <SkeletonShape className="size-3 rounded" />
          </div>}
        </li>
      ))}
    </EventList>
  );
}
