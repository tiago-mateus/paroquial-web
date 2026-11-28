import { useState } from "react";
import type { DailyViews } from "../../../shared/api/analytics";

const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" });
const number = new Intl.NumberFormat("pt-BR");
const dateAt = (date: string) => new Date(`${date}T00:00:00Z`);
const countLabel = (count: number) => `${number.format(count)} ${count === 1 ? "visualização" : "visualizações"}`;

export function AnalyticsTrend({ days }: { days: DailyViews[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const last = days.length - 1;
  const max = Math.max(2, Math.ceil(Math.max(...days.map(day => day.views)) / 2) * 2);
  const x = (index: number) => index / Math.max(1, last) * 100;
  const y = (views: number) => 100 - views / max * 96;
  const points = days.map((day, index) => `${x(index)},${y(day.views)}`).join(" ");
  const index = activeIndex ?? last;
  const active = days[index];
  const ticks = [...new Set([0, Math.round(last / 3), Math.round(last * 2 / 3), last])];
  const activeLabel = `${fullDate.format(dateAt(active.date))} · ${countLabel(active.views)}`;

  return <section aria-label="Evolução das visualizações" className="min-w-0 border-t border-line pt-4">
    <h3 className="m-0 font-display text-lg font-medium">Evolução das visualizações</h3>
    <div className="mt-3 grid h-36 min-w-0 grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-2 sm:h-40">
      <div className="relative min-w-5 text-right text-xs tabular-nums text-muted" aria-hidden="true">
        {[max, max / 2, 0].map(value => <span key={value} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(value)}%` }}>{number.format(value)}</span>)}
        <span className="invisible">{number.format(max)}</span>
      </div>
      <div className="relative min-w-0 rounded-sm focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-focus"
        onPointerMove={event => {
          if (event.pointerType === "touch") return;
          const bounds = event.currentTarget.getBoundingClientRect();
          setActiveIndex(Math.max(0, Math.min(last, Math.round((event.clientX - bounds.left) / bounds.width * last))));
        }}
        onPointerLeave={() => setActiveIndex(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 block size-full overflow-visible">
          {[max, max / 2, 0].map(value => <line key={value} x1="0" x2="100" y1={y(value)} y2={y(value)} vectorEffect="non-scaling-stroke" className="stroke-line" />)}
          <polygon points={`0,100 ${points} ${x(last)},100`} className="fill-primary/8" />
          <polyline points={points} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-primary" />
        </svg>
        <input type="range" min={0} max={last} value={index} aria-label="Dia do gráfico de visualizações" aria-valuetext={activeLabel}
          onFocus={() => setActiveIndex(current => current ?? last)} onBlur={() => setActiveIndex(null)}
          onChange={event => setActiveIndex(Number(event.target.value))}
          className="absolute inset-0 m-0 size-full cursor-crosshair opacity-0" />
        {activeIndex !== null ? <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute inset-y-0 border-l border-primary/40" style={{ left: `${x(index)}%` }} />
          <span className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" style={{ left: `${x(index)}%`, top: `${y(active.views)}%` }} />
          <span className={`absolute top-0 rounded-md border border-line bg-surface px-2 py-1 text-xs font-semibold tabular-nums text-ink ${index > last / 2 ? "right-2" : "left-2"}`}>{activeLabel}</span>
        </div> : null}
      </div>
    </div>
    <div aria-hidden="true" className="mt-2 flex justify-between pl-7 text-xs tabular-nums text-muted">
      {ticks.map(tick => <span key={tick}>{shortDate.format(dateAt(days[tick].date))}</span>)}
    </div>
    <details className="mt-2 text-sm text-muted">
      <summary className="w-fit cursor-pointer rounded py-1.5 focus-visible:outline-2 focus-visible:outline-focus">Dados por dia</summary>
      <table className="mt-1 w-full border-collapse text-left tabular-nums">
        <thead><tr><th scope="col" className="py-1">Data</th><th scope="col" className="py-1 text-right">Visualizações</th></tr></thead>
        <tbody>{days.map(day => <tr key={day.date} className="border-t border-line"><td className="py-1">{fullDate.format(dateAt(day.date))}</td><td className="py-1 text-right">{number.format(day.views)}</td></tr>)}</tbody>
      </table>
    </details>
  </section>;
}
