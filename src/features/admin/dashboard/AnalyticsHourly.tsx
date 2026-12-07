import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { HourlyAnalytics } from "../../../shared/api/analytics";

const count = new Intl.NumberFormat("pt-BR");
const hourLabel = (hour: number) => String(hour).padStart(2, "0") + "h";
const range = (hour: number) => hourLabel(hour) + "–" + hourLabel(hour + 1);

export function AnalyticsHourly({ data }: { data?: HourlyAnalytics }) {
  const [selectedHour, setSelectedHour] = useState<number>();
  const availableFrom = data?.availableFromHour;
  const hours = data && availableFrom != null
    ? data.hours.filter(({ hour }) => hour >= availableFrom && hour <= data.currentHour)
    : [];
  const max = Math.max(2, Math.ceil(Math.max(0, ...hours.flatMap(({ views, clicks }) => [views, clicks])) / 2) * 2);
  const hasActivity = hours.some(({ views, clicks }) => views > 0 || clicks > 0);
  const partialStart = data?.coverageStartTime;
  const selected = hours.find(({ hour }) => hour === selectedHour) ?? hours.at(-1);
  const ticks = new Set([0, Math.round((hours.length - 1) / 3), Math.round((hours.length - 1) * 2 / 3), hours.length - 1]);
  const columns = { gridTemplateColumns: `repeat(${hours.length}, minmax(0, 1fr))` };

  return <section aria-labelledby="analytics-hourly-heading" className="min-w-0 border-t border-line pt-4">
    <h3 id="analytics-hourly-heading" className="m-0 font-display text-lg font-medium">Acessos por hora</h3>
    {!hours.length ? <p className="mb-0 mt-2 text-sm text-muted">O detalhamento por hora ainda não está disponível. Os totais de hoje aparecem acima.</p> : <>
      <p className="mb-0 mt-1 text-sm text-muted">Horário local da paróquia. A hora atual ainda está em andamento.</p>
      {partialStart ? <p className="mb-0 mt-1 text-sm text-muted">Coleta por hora disponível a partir de {partialStart}. As faixas anteriores não foram medidas.</p> : null}
      {hasActivity && selected ? <>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-selection/45 px-3 py-2.5 text-sm tabular-nums">
          <span className="font-semibold">{range(selected.hour)}{selected.hour === data?.currentHour ? " · Em andamento" : ""}</span>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-sm bg-primary" />Visualizações <strong>{count.format(selected.views)}</strong></span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-sm border-2 border-primary bg-surface" />Cliques <strong>{count.format(selected.clicks)}</strong></span>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <div aria-hidden="true" className="flex h-32 flex-col justify-between text-right text-xs tabular-nums text-muted">
            {[max, max / 2, 0].map(value => <span key={value}>{count.format(value)}</span>)}
          </div>
          <div className="relative h-32 min-w-0 rounded-sm focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-focus"
            onPointerMove={event => {
              if (event.pointerType === "touch") return;
              const bounds = event.currentTarget.getBoundingClientRect();
              const index = Math.min(hours.length - 1, Math.max(0, Math.floor((event.clientX - bounds.left) / bounds.width * hours.length)));
              setSelectedHour(hours[index].hour);
            }}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              {[max, max / 2, 0].map(value => <span key={value} className="block border-t border-line" />)}
            </div>
            <div aria-hidden="true" className="relative grid h-full min-w-0 gap-px sm:gap-1" style={columns}>
              {hours.map(({ hour, views, clicks }) => <div key={hour} className={`flex min-w-0 items-end justify-center gap-px rounded-t-sm ${hour === selected.hour ? "bg-selection" : ""}`}>
                <span className="w-[40%] max-w-5 rounded-t-sm bg-primary" style={{ height: `${views / max * 100}%` }} />
                <span className={clicks ? "w-[40%] max-w-5 rounded-t-sm border-2 border-primary bg-surface" : "w-[40%] max-w-5"}
                  style={{ height: `${clicks / max * 100}%` }} />
              </div>)}
            </div>
            {hours.length > 1 ? <input type="range" min={hours[0].hour} max={hours[hours.length - 1].hour} value={selected.hour}
              aria-label="Hora do gráfico de acessos" aria-valuetext={`${range(selected.hour)}, ${count.format(selected.views)} visualizações, ${count.format(selected.clicks)} cliques${selected.hour === data?.currentHour ? ", hora em andamento" : ""}`}
              onChange={event => setSelectedHour(Number(event.target.value))}
              className="absolute inset-0 m-0 size-full cursor-crosshair opacity-0" /> : null}
          </div>
          <div aria-hidden="true" className="col-start-2 mt-1 grid gap-px text-xs tabular-nums text-muted sm:gap-1" style={columns}>
            {hours.map(({ hour }, index) => ticks.has(index) && <span key={hour} style={{ gridColumnStart: index + 1 }}
              className="justify-self-center first:justify-self-start last:not-first:justify-self-end">{hourLabel(hour)}</span>)}
          </div>
        </div>
      </> : <p className="mb-0 mt-2 text-sm text-muted">Nenhum acesso ou clique registrado nas horas monitoradas.</p>}
      <details className="group mt-2 text-sm">
        <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded font-semibold text-primary focus-visible:outline-2 focus-visible:outline-focus">
          <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" /> Ver dados por hora
        </summary>
        <table className="mt-1 w-full border-collapse text-left tabular-nums" aria-label="Visualizações e cliques por hora">
          <thead><tr><th scope="col" className="py-1">Horário</th><th scope="col" className="py-1 text-right">Visualizações</th><th scope="col" className="py-1 text-right">Cliques</th></tr></thead>
          <tbody>{hours.map(({ hour, views, clicks }) => <tr key={hour} className="border-t border-line">
            <th scope="row" className="py-1 font-normal">{range(hour)}</th>
            <td className="py-1 text-right">{count.format(views)}</td>
            <td className="py-1 text-right">{count.format(clicks)}</td>
          </tr>)}</tbody>
        </table>
      </details>
    </>}
  </section>;
}
