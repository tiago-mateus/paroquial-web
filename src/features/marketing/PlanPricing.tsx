import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { capacityLabel, capacityRows, commercialCycles, commercialPrice, commercialRequestPath, cycleLabels, type CommercialPlan, type CommercialCycle } from "./commercialCatalog";
import { LANDING_CONTAINER, LANDING_PRIMARY, LANDING_TITLE } from "./landingStyles";

const outline = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-control-border bg-surface px-4 py-2 text-center text-sm font-bold text-primary hover:bg-selection";

export function PlanPricing({ cycle, onCycleChange, institutionalHref, plans, freeAvailable }: {
  cycle: CommercialCycle;
  plans: readonly CommercialPlan[];
  freeAvailable: boolean;
  onCycleChange: (cycle: CommercialCycle) => void;
  institutionalHref: string | undefined;
}) {
  return <section id="planos" aria-labelledby="titulo-planos" className="scroll-mt-8 border-y border-line bg-canvas py-16 md:py-24">
    <div className={LANDING_CONTAINER}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 id="titulo-planos" className={LANDING_TITLE}>Planos para a sua paróquia</h2>
          <p id="condicoes-planos" className="mb-0 mt-3 max-w-[60ch] leading-7 text-muted">Valores e limites previstos para o lançamento. {freeAvailable ? "O Gratuito pode ser ativado online. Para os planos pagos, registre interesse e confirme as condições com o atendimento." : "Você já pode registrar interesse. A disponibilidade e as condições são confirmadas pelo atendimento."}</p>
        </div>
        <fieldset className="m-0 inline-flex rounded-xl border border-control-border bg-surface p-1">
          <legend className="sr-only">Ciclo de cobrança</legend>
          {commercialCycles.map(option => <label key={option} className="cursor-pointer">
            <input className="peer sr-only" type="radio" name="commercial-cycle" checked={cycle === option} onChange={() => onCycleChange(option)} />
            <span className="inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-bold peer-checked:bg-primary peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">{cycleLabels[option]}</span>
          </label>)}
        </fieldset>
      </div>
      <div className="grid gap-4 min-[580px]:grid-cols-2 xl:grid-cols-4">
        {plans.map(plan => {
          const price = commercialPrice(plan, cycle);
          const recommended = plan.id === "premium";
          const annual = cycle === "annual" && plan.annual > 0;
          return <article key={plan.id} aria-labelledby={`plano-${plan.id}`} aria-describedby="condicoes-planos" className={`flex min-w-0 flex-col rounded-2xl border bg-surface p-5 ${recommended ? "border-primary" : "border-line"}`}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 id={`plano-${plan.id}`} className="m-0 font-display text-2xl">{plan.name}</h3>
              {recommended && <span className="rounded-md bg-selection px-2 py-1 text-xs font-bold text-ink">Recomendado</span>}
            </div>
            <p className="mb-4 mt-2 text-sm leading-6 text-muted xl:min-h-18">{plan.description}</p>
            <div className="mb-4 border-b border-line pb-4" aria-live="polite">
              <p className="m-0"><strong className="text-3xl font-extrabold tabular-nums">{price.equivalent}</strong>{plan.monthly !== 0 && <span className="text-sm text-muted"> / mês{annual ? " equivalente" : ""}</span>}</p>
              <p className="mb-0 mt-2 text-sm font-bold">{plan.monthly === 0 ? "Sem cartão ou mensalidade" : annual ? price.annualTotal + " cobrados por ano" : "Cobrança mensal prevista"}</p>
              {annual && <p className="mb-0 mt-1 text-sm text-muted">Economia de {price.annualSaving} por ano</p>}
            </div>
            <ul className="mb-5 mt-0 grid list-none gap-2 p-0 text-sm leading-6">
              {capacityRows.map(([id, name]) => <li key={id}><span className="font-bold">{name}</span><span className="block text-muted">{capacityLabel(plan, id)}</span></li>)}
            </ul>
            <Link className={`mt-auto ${recommended ? LANDING_PRIMARY : outline}`} to={plan.id === "free" && freeAvailable ? "/assinar/gratuito" : commercialRequestPath(plan.id, cycle)}>{plan.id === "free" ? (freeAvailable ? "Começar gratuitamente" : "Solicitar o Gratuito") : `Escolher ${plan.name}`}<ArrowRight size={16} aria-hidden="true" className="shrink-0" /></Link>
          </article>;
        })}
      </div>
      <details id="comparativo" className="mt-5 rounded-xl border border-line bg-surface px-5">
        <summary className="cursor-pointer py-4 font-bold text-primary">Comparar limites previstos</summary>
        <div className="grid gap-x-8 pb-5 md:grid-cols-2">
          {capacityRows.map(([id, name]) => <div key={id} className="border-t border-line py-4">
            <h3 className="mb-2 mt-0 font-display text-xl">{name}</h3>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {plans.map(plan => <div key={plan.id} className="contents"><dt className="font-bold">{plan.name}</dt><dd className="m-0">{capacityLabel(plan, id)}</dd></div>)}
            </dl>
          </div>)}
        </div>
      </details>
      <article className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-selection p-5 md:p-8">
        <div className="max-w-[56ch]">
          <h3 className="m-0 font-display text-2xl">Institucional <span className="ms-2 font-sans text-sm font-bold">Sob consulta</span></h3>
          <p className="mb-0 mt-2 leading-7 text-muted">Para dioceses, congregações e santuários. Conte como suas comunidades trabalham e quais necessidades a solução precisa atender.</p>
        </div>
        {institutionalHref && <a className={outline} href={institutionalHref}>Conversar sobre uma solução institucional</a>}
      </article>
    </div>
  </section>;
}
