import type { HourlyAnalytics } from "../../../shared/api/analytics";

const count = new Intl.NumberFormat("pt-BR");
const hourLabel = (hour: number) => String(hour).padStart(2, "0") + "h";
const range = (hour: number) => hourLabel(hour) + "–" + hourLabel(hour + 1);

export function AnalyticsHourly({ data }: { data?: HourlyAnalytics }) {
  const availableFrom = data?.availableFromHour;
  const hours = data && availableFrom != null
    ? data.hours.filter(({ hour }) => hour >= availableFrom && hour <= data.currentHour)
    : [];
  const max = Math.max(1, ...hours.flatMap(({ views, clicks }) => [views, clicks]));
  const hasActivity = hours.some(({ views, clicks }) => views > 0 || clicks > 0);
  const partialStart = data?.coverageStartTime;

  return <section aria-labelledby="analytics-hourly-heading" className="min-w-0 border-t border-line pt-4">
    <h3 id="analytics-hourly-heading" className="m-0 font-display text-lg font-medium">Acessos por hora</h3>
    {!hours.length ? <p className="mb-0 mt-2 text-sm text-muted">O detalhamento por hora ainda não está disponível. Os totais de hoje aparecem acima.</p> : <>
      <p className="mb-0 mt-1 text-sm text-muted">Horário da paróquia ({data?.timeZone}). A hora atual ainda está em andamento.</p>
      {partialStart ? <p className="mb-0 mt-1 text-sm text-muted">Coleta por hora disponível a partir de {partialStart}. As faixas anteriores não foram medidas.</p> : null}
      {hasActivity ? <>
        <div aria-hidden="true" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-primary" />Visualizações</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm border-2 border-primary bg-surface" />Cliques</span>
        </div>
        <div aria-hidden="true" className="mt-2 grid h-28 min-w-0 gap-px border-b border-line sm:gap-1"
          style={{ gridTemplateColumns: "repeat(" + hours.length + ", minmax(0, 1fr))" }}>
          {hours.map(({ hour, views, clicks }) => <div key={hour} className="flex min-w-0 items-end justify-center gap-px">
            <span className="w-[40%] max-w-5 rounded-t-sm bg-primary" style={{ height: (views / max * 100) + "%" }} />
            <span className={clicks ? "w-[40%] max-w-5 rounded-t-sm border-2 border-primary bg-surface" : "w-[40%] max-w-5"}
              style={{ height: (clicks / max * 100) + "%" }} />
          </div>)}
        </div>
        <div aria-hidden="true" className="mt-1 flex justify-between text-xs text-muted">
          <span>{hourLabel(hours[0].hour)}</span>{hours.length > 1 ? <span>{hourLabel(hours[hours.length - 1].hour)}</span> : null}
        </div>
      </> : <p className="mb-0 mt-2 text-sm text-muted">Nenhum acesso ou clique registrado nas horas monitoradas.</p>}
      <details className="mt-3 text-sm">
        <summary className="w-fit cursor-pointer rounded py-1.5 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-focus">Ver dados por hora</summary>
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
