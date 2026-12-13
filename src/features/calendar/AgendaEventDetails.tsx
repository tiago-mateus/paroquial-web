import { CalendarDays } from "lucide-react";
import { getChurchDirectionsHref } from "../../shared/api/churches";
import type { CalendarEvent } from "../../shared/api/events";
import { DirectionsLink } from "../../shared/components/DirectionsLink";
import { PublicDialog } from "../../shared/components/PublicDialog";
import { usePublicChurches } from "../../shared/hooks/usePublicChurches";
import { formatWallDate, parseWallClock, wallDateKey } from "../../shared/lib/parishTime";
import { formatEventTimeRange } from "../events/event.utils";

export function AgendaEventDetails({ event, onClose, tenantSlug, locationContext }: { event: CalendarEvent | null; onClose: () => void; tenantSlug: string; locationContext?: string }) {
  const location = event?.location?.trim();
  const churches = usePublicChurches(tenantSlug, { enabled: Boolean(location), retry: false });

  if (!event) return null;
  const matches = location ? churches.data?.filter(church => church.nome.trim().localeCompare(location, "pt-BR", { sensitivity: "accent" }) === 0) : undefined;
  const churchHref = matches?.length === 1 ? getChurchDirectionsHref(matches[0]) : null;
  const directionsHref = churchHref ?? (location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([location, locationContext].filter(Boolean).join(", "))}` : null);
  const start = parseWallClock(event.start);
  const date = start === null ? null : formatWallDate(start, { weekday: "long", day: "numeric", month: "long" });
  const timing = formatEventTimeRange(event, " às ").replace(/(\d{2}):(\d{2})/g, "$1h$2");
  const description = event.description?.trim();

  return <PublicDialog open onClose={onClose} title={event.title} closeLabel="Fechar detalhes" compactHeader>
    <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-5">
        <span className="inline-flex min-w-0 items-start gap-2 text-muted">
          <CalendarDays size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
          {start !== null && date ? (
            <time dateTime={wallDateKey(start)} className="min-w-0">
              {date.charAt(0).toLocaleUpperCase("pt-BR") + date.slice(1)}
              <span className="sr-only"> de {formatWallDate(start, { year: "numeric" })}</span>
            </time>
          ) : <span>Data a confirmar</span>}
        </span>
        <strong className="whitespace-nowrap text-base font-bold leading-5 tabular-nums text-primary">
          <span aria-hidden="true" className="mr-2 text-muted">·</span>{timing}
        </strong>
      </div>
      <p className="mb-0 mt-3 text-base font-medium leading-6 text-ink [overflow-wrap:anywhere]">{location || "Local a confirmar"}</p>
      <DirectionsLink href={directionsHref} destination={location} trailingIcon className="mt-3 flex w-full justify-center" />
      {event.repeat !== "none" ? <p className="mb-0 mt-3 text-sm leading-5 text-muted">{formatRepeat(event)}</p> : null}
      {description ? <div className="mt-5 border-t border-line pt-4">
        <h3 className="m-0 text-sm font-bold text-ink">Sobre o evento</h3>
        <p className="mb-0 mt-1.5 whitespace-pre-wrap text-sm leading-6 text-muted [overflow-wrap:anywhere]">{description}</p>
      </div> : null}
    </div>
  </PublicDialog>;
}

function formatRepeat(event: CalendarEvent) {
  if (event.repeat === "weekly") return "Evento semanal";
  if (event.repeat === "monthly") return "Evento mensal";
  return "Evento recorrente";
}
