import { ArrowUpRight, BookOpen } from "lucide-react";
import type { LiturgicalReading } from "../../shared/api/liturgy";
import { getLiturgyDateKey } from "../../shared/api/liturgy";
import { SkeletonShape } from "../../shared/components/PublicSkeleton";
import "./daily-liturgy.css";

export type LiturgyStatus = "loading" | "error" | "ready";
const gospelNames: Record<string, string> = { Mt: "Mateus", Mc: "Marcos", Lc: "Lucas", Jo: "João" };

function gospelReference(reference: string) {
  return reference.trim().replace(/^(Mt|Mc|Lc|Jo)\.?\s*/u, (_, book: string) => `${gospelNames[book]} `);
}

function liturgyDate(value: string) {
  const date = new Date(`${value}T12:00:00-03:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime())) return null;
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...options }).format(date).replace(/\./g, "");
  return { short: format({ day: "2-digit", month: "short" }).replace(" de ", " ").toLocaleUpperCase("pt-BR"), full: format({ weekday: "long", day: "numeric", month: "long", year: "numeric" }) };
}

export function DailyLiturgyCard({ reading, status, className = "" }: { reading?: LiturgicalReading; status: LiturgyStatus; className?: string }) {
  const ready = status === "ready" && Boolean(reading?.referencia?.trim());
  const color = ready ? reading?.cor?.trim().toLocaleLowerCase("pt-BR") : "neutro";
  const dateKey = ready && reading?.data ? reading.data : getLiturgyDateKey();
  const date = liturgyDate(dateKey);
  const excerpt = ready ? reading?.trecho?.trim() : undefined;
  const reference = ready ? gospelReference(reading!.referencia!) : undefined;

  return <article className={`daily-liturgy ${className}`} data-liturgy-color={color} aria-busy={status === "loading"}>
    <a className="daily-liturgy__link" href="https://liturgiadiaria.edicoescnbb.com.br" target="_blank" rel="noopener noreferrer" aria-label="Acompanhar liturgia no site da CNBB (abre em nova aba)">
      <header className="daily-liturgy__header">
        <h3 className="m-0 flex items-center gap-2 text-sm font-semibold leading-5"><BookOpen size={18} strokeWidth={1.75} aria-hidden="true" />Liturgia diária</h3>
        {date ? <time dateTime={dateKey} aria-label={date.full} className="daily-liturgy__date">{date.short}</time> : null}
      </header>
      <div className="daily-liturgy__body">
        <BookOpen className="daily-liturgy__illustration" strokeWidth={0.8} aria-hidden="true" />
        {status === "loading" ? <div aria-hidden="true" className="my-5 grid gap-3"><SkeletonShape className="h-7 w-11/12 rounded" /><SkeletonShape className="h-7 w-3/4 rounded" /><SkeletonShape className="h-4 w-1/2 rounded" /></div> : ready ? <>
          {excerpt ? <blockquote className="daily-liturgy__excerpt">“{excerpt}”</blockquote> : <p className="daily-liturgy__excerpt">{reference}</p>}
        </> : <p className="daily-liturgy__unavailable">{status === "error" ? "Não foi possível carregar a liturgia de hoje." : "A liturgia de hoje ainda não está disponível."}</p>}
      </div>
      <footer className="daily-liturgy__footer">
        <span className="daily-liturgy__reference">{excerpt ? reference : "Leitura na CNBB"}</span>
        <span className="daily-liturgy__cta">Ler liturgia<ArrowUpRight size={15} aria-hidden="true" /></span>
      </footer>
    </a>
    {status === "loading" ? <span className="sr-only" role="status">Carregando a liturgia de hoje…</span> : !ready ? <span className="sr-only" role="status">{status === "error" ? "Liturgia indisponível. A leitura completa está disponível no site da CNBB." : "Liturgia ainda não disponível. Consulte o site da CNBB."}</span> : null}
  </article>;
}
