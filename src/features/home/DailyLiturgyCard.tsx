import { ArrowUpRight, BookOpen } from "lucide-react";
import { useId, type ReactNode } from "react";
import type { LiturgicalReading } from "../../shared/api/liturgy";
import { SkeletonShape } from "../../shared/components/PublicSkeleton";
import "./daily-liturgy.css";

export type LiturgyStatus = "loading" | "error" | "ready";
const gospelNames: Record<string, string> = { Mt: "Mateus", Mc: "Marcos", Lc: "Lucas", Jo: "João" };
const weekdays = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];

function gospelReference(reference: string) {
  return reference.trim().replace(/^(Mt|Mc|Lc|Jo)\.?\s*/u, (_, book: string) => `${gospelNames[book]} `);
}

function celebrationLabel(value?: string | null) {
  return value?.trim().replace(/^([2-6])ª\s*-?\s*feira\b/iu, (_, day: string) => weekdays[Number(day) - 2]);
}

export function DailyLiturgyCard({ reading, status, footer }: { reading?: LiturgicalReading; status: LiturgyStatus; footer?: ReactNode }) {
  const descriptionId = useId();
  const reference = status === "ready" && reading?.referencia?.trim() ? gospelReference(reading.referencia) : undefined;
  const color = reference ? reading?.cor?.trim().toLocaleLowerCase("pt-BR") : "neutro";
  const celebration = reference ? celebrationLabel(reading?.liturgia) : undefined;
  const gospelLabel = reference ? `Evangelho do dia · ${reference}` : "Evangelho do dia";
  const message = status === "loading" ? "Carregando a liturgia de hoje…"
    : status === "error" ? "Liturgia indisponível no momento" : "Leitura de hoje ainda não disponível";

  return (
    <article className={footer ? "daily-liturgy-card daily-liturgy-card--with-footer" : "daily-liturgy-card"} data-liturgy-color={color}>
      <a
        className="daily-liturgy"
        aria-busy={status === "loading"}
        href="https://liturgiadiaria.edicoescnbb.com.br"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${gospelLabel}, consultar na CNBB (abre em nova aba)`}
        aria-describedby={celebration ? descriptionId : undefined}
      >
        <span className="daily-liturgy__icon" aria-hidden="true"><BookOpen size={19} strokeWidth={1.75} /></span>
        <div className="daily-liturgy__copy">
          <h3 className="daily-liturgy__title">
            <span>Evangelho do dia</span>
            {reference ? <>{" "}<span className="daily-liturgy__reference">{reference}</span></> : null}
          </h3>
          {celebration ? (
            <p id={descriptionId} className="daily-liturgy__detail">{celebration}</p>
          ) : !reference ? (
            <p className="daily-liturgy__detail" aria-hidden="true">{message}</p>
          ) : null}
        </div>
        <ArrowUpRight size={17} strokeWidth={1.75} aria-hidden="true" />
      </a>
      {footer ? <footer className="daily-liturgy__footer">{footer}</footer> : null}
      {!reference ? <span className="sr-only" role="status">{message}</span> : null}
    </article>
  );
}

export function DailyLiturgyPlaceholder() {
  return (
    <div className="daily-liturgy daily-liturgy--placeholder" aria-hidden="true">
      <SkeletonShape className="size-10 rounded-lg" />
      <div className="grid gap-2">
        <SkeletonShape className="h-4 w-32 rounded" />
        <SkeletonShape className="h-3 w-44 max-w-full rounded" />
      </div>
    </div>
  );
}
