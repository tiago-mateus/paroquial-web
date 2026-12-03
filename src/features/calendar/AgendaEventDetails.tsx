import { CalendarDays, Clock, MapPin, Repeat2 } from "lucide-react";
import { getChurchDirectionsHref } from "../../shared/api/churches";
import type { CalendarEvent } from "../../shared/api/events";
import { DirectionsLink } from "../../shared/components/DirectionsLink";
import { PublicDialog } from "../../shared/components/PublicDialog";
import { usePublicChurches } from "../../shared/hooks/usePublicChurches";
import { formatWallDate, parseWallClock } from "../../shared/lib/parishTime";
import { formatEventTimeRange, publicEventTypeLabels } from "../events/event.utils";

export function AgendaEventDetails({ event, onClose, tenantSlug, locationContext }: { event: CalendarEvent | null; onClose: () => void; tenantSlug: string; locationContext?: string }) {
  const location = event?.location?.trim();
  const churches = usePublicChurches(tenantSlug, { enabled: Boolean(location), retry: false });

  if (!event) return null;
  const matches = location ? churches.data?.filter(church => church.nome.trim().localeCompare(location, "pt-BR", { sensitivity: "accent" }) === 0) : undefined;
  const churchHref = matches?.length === 1 ? getChurchDirectionsHref(matches[0]) : null;
  const directionsHref = churchHref ?? (location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([location, locationContext].filter(Boolean).join(", "))}` : null);

  return <PublicDialog open onClose={onClose} title={event.title} description={publicEventTypeLabels[event.type]} closeLabel="Fechar detalhes">
    <div className="grid gap-3 px-5 py-4 text-base text-muted">
      <Detail icon={<CalendarDays size={17} />} label={formatDate(event.start)} />
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3 rounded-xl bg-selection p-3">
        <span className="grid h-10 w-10 place-items-center text-primary"><Clock size={21} aria-hidden="true" /></span>
        <div><p className="m-0 text-[13px] text-primary">Horário</p><p className="mb-0 mt-1 text-xl font-extrabold leading-7 tabular-nums text-primary">{formatEventTimeRange(event, " às ")}</p></div>
      </div>
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/40 text-accent-ink"><MapPin size={19} aria-hidden="true" /></span>
        <div className="min-w-0"><p className="m-0 text-[13px] text-muted">Local</p><p className="mb-0 mt-1 font-semibold leading-6 text-ink [overflow-wrap:anywhere]">{location || "Local a confirmar"}</p>
          <DirectionsLink href={directionsHref} destination={location} variant="text" trailingIcon className="mt-2" />
        </div>
      </div>
      {event.repeat !== "none" ? <Detail icon={<Repeat2 size={17} />} label={formatRepeat(event)} /> : null}
      {event.description?.trim() ? <div className="mt-1 rounded-2xl bg-canvas p-4">
        <h3 className="m-0 text-sm font-bold text-ink">Sobre o evento</h3>
        <p className="mb-0 mt-2 whitespace-pre-wrap leading-6 text-muted [overflow-wrap:anywhere]">{event.description}</p>
      </div> : null}
    </div>
  </PublicDialog>;
}

function Detail({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/40 text-accent-ink">{icon}</span><span className="font-medium leading-6">{label}</span></div>;
}
function formatDate(value: string) {
  const wallTime = parseWallClock(value);
  return wallTime === null ? "Data a confirmar" : formatWallDate(wallTime, { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}
function formatRepeat(event: CalendarEvent) {
  if (event.repeat === "weekly") return "Evento semanal";
  if (event.repeat === "monthly") return "Evento mensal";
  return "Evento recorrente";
}
