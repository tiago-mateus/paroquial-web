import { Clock, MapPin } from "lucide-react";
import { getChurchDirectionsHref } from "../../shared/api/churches";
import type { CalendarEvent } from "../../shared/api/events";
import { DirectionsLink } from "../../shared/components/DirectionsLink";
import { PublicDialog } from "../../shared/components/PublicDialog";
import { usePublicChurches } from "../../shared/hooks/usePublicChurches";
import { formatWallDate, parseWallClock, wallDateKey } from "../../shared/lib/parishTime";
import { formatEventTimeRange } from "./event.utils";

export function PublicEventDetails({ event, onClose, tenantSlug, locationContext }: { event: CalendarEvent | null; onClose: () => void; tenantSlug: string; locationContext?: string }) {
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

  return <PublicDialog open onClose={onClose} title={event.title} closeLabel="Fechar detalhes" compactHeader={
    start !== null && date ? (
      <time dateTime={wallDateKey(start)} className="min-w-0">
        {date.charAt(0).toLocaleUpperCase("pt-BR") + date.slice(1)}
        <span className="sr-only"> de {formatWallDate(start, { year: "numeric" })}</span>
      </time>
    ) : <span>Data a confirmar</span>
  }>
    <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
      <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-1 pb-4">
        <Clock size={19} aria-hidden="true" className="mt-1 text-primary" />
        <strong className="text-xl font-extrabold tabular-nums text-primary">{timing}</strong>
        {event.repeat !== "none" && <p className="col-start-2 m-0 text-sm text-muted">{formatRepeat(event)}</p>}
      </div>
      <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 border-t border-line pt-4">
        <MapPin size={19} aria-hidden="true" className="mt-0.5 text-primary" />
        <p className="m-0 text-base font-semibold leading-6 text-ink [overflow-wrap:anywhere]">{location || "Local a confirmar"}</p>
        <DirectionsLink href={directionsHref} destination={location} className="col-span-2 justify-center" />
      </div>
      {description ? <div className="mt-5 border-t border-line pt-4">
        <h3 className="m-0 text-sm font-bold text-ink">Sobre o evento</h3>
        <p className="mb-0 mt-1.5 whitespace-pre-wrap text-base leading-6 text-muted [overflow-wrap:anywhere]">{description}</p>
      </div> : null}
    </div>
  </PublicDialog>;
}

function formatRepeat(event: CalendarEvent) {
  if (event.repeat === "weekly") return "Evento semanal";
  if (event.repeat === "monthly") return "Evento mensal";
  return "Evento recorrente";
}
