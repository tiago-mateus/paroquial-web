import { ArrowRight } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { capacityLabel, capacityRows, commercialPrice, commercialRequestPath, type CommercialPlan } from "./commercialCatalog";
import { LANDING_CONTAINER, LANDING_PRIMARY, LANDING_TITLE } from "./landingStyles";

const outline = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-control-border bg-surface px-4 py-2 text-center text-sm font-bold text-primary hover:bg-selection";
const compactPlans = "(width < 64rem)";

function centerPlan(track: HTMLDivElement, planId: string, behavior: ScrollBehavior) {
  const card = track.querySelector<HTMLElement>(`[data-plan="${planId}"]`);
  if (!card) return;

  const trackBounds = track.getBoundingClientRect();
  const cardBounds = card.getBoundingClientRect();
  track.scrollTo({
    left: track.scrollLeft + cardBounds.left - trackBounds.left + (cardBounds.width - track.clientWidth) / 2,
    behavior,
  });
}

export function PlanPricing({ institutionalHref, plans, freeAvailable }: {
  plans: readonly CommercialPlan[];
  freeAvailable: boolean;
  institutionalHref: string | undefined;
}) {
  const freePlan = plans.find(plan => plan.id === "free");
  const paidPlans = plans.filter(plan => plan.id !== "free");
  const trackRef = useRef<HTMLDivElement>(null);
  const [activePlan, setActivePlan] = useState<CommercialPlan["id"]>("premium");

  useLayoutEffect(() => {
    const media = window.matchMedia(compactPlans);
    const showPremium = () => {
      if (media.matches && trackRef.current) centerPlan(trackRef.current, "premium", "instant");
    };
    showPremium();
    media.addEventListener("change", showPremium);
    return () => media.removeEventListener("change", showPremium);
  }, []);

  function updateActivePlan(track: HTMLDivElement) {
    const middle = track.getBoundingClientRect().left + track.clientWidth / 2;
    const visible = Array.from(track.children).find(card => {
      const { left, right } = card.getBoundingClientRect();
      return left <= middle && middle <= right;
    });
    const plan = paidPlans.find(item => item.id === visible?.getAttribute("data-plan"));
    if (plan) setActivePlan(plan.id);
  }

  return <section id="planos" aria-labelledby="titulo-planos" className="scroll-mt-8 border-y border-line bg-canvas py-16 md:py-24">
    <div className={LANDING_CONTAINER}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h2 id="titulo-planos" className={LANDING_TITLE}>Planos para a sua paróquia</h2>
          <p id="condicoes-planos" className="mb-0 mt-3 max-w-[60ch] leading-7 text-muted">Valores e limites previstos para o lançamento. {freeAvailable ? "O Gratuito pode ser ativado online. Para os planos pagos, registre interesse e confirme as condições com o atendimento." : "Você já pode registrar interesse. A disponibilidade e as condições são confirmadas pelo atendimento."}</p>
        </div>
      </div>
      {freePlan && <article className="landing-plan-band" aria-labelledby="plano-free">
        <div>
          <h3 id="plano-free" className="m-0 font-display text-2xl">Gratuito <span className="ms-2 font-sans text-base font-bold">R$ 0,00</span></h3>
          <p className="mb-0 mt-2 text-muted">Para publicar a programação e os canais oficiais da Matriz. Sem cartão ou mensalidade.</p>
          <PlanLimits plan={freePlan} />
        </div>
        <Link className={outline} to={freeAvailable ? "/assinar/gratuito" : commercialRequestPath("free", "monthly")}>
          {freeAvailable ? "Começar gratuitamente" : "Solicitar o Gratuito"} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </article>}
      <div className="mb-2 flex items-center justify-between gap-2 lg:hidden">
        <p className="m-0 text-sm text-muted">Deslize para ver os planos</p>
        <div className="flex" role="group" aria-label="Navegar entre os planos pagos">
          {paidPlans.map(plan => (
            <button
              key={plan.id}
              type="button"
              className="landing-plan-dot"
              aria-label={`Mostrar ${plan.name}`}
              aria-controls="planos-pagos"
              aria-pressed={activePlan === plan.id}
              onClick={() => {
                const track = trackRef.current;
                if (track) centerPlan(track, plan.id, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
              }}
            ><span aria-hidden="true" /></button>
          ))}
        </div>
      </div>
      <div id="planos-pagos" ref={trackRef} onScroll={event => updateActivePlan(event.currentTarget)} className="landing-paid-plans grid gap-4 lg:grid-cols-3">
        {paidPlans.map(plan => {
          const monthly = commercialPrice(plan, "monthly");
          const annual = commercialPrice(plan, "annual");
          const discount = (1 - plan.annual / (plan.monthly * 12)).toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: 2 });
          return <article key={plan.id} data-plan={plan.id} aria-labelledby={"plano-" + plan.id} aria-describedby="condicoes-planos" className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-5 md:p-6">
            <h3 id={"plano-" + plan.id} className="m-0 font-display text-2xl">{plan.name}</h3>
            <p className="mb-4 mt-2 text-sm leading-6 text-muted lg:min-h-12">{plan.description}</p>
            <p className="m-0"><strong className="text-4xl font-extrabold tabular-nums">{monthly.equivalent}</strong> <span className="text-sm text-muted">por mês</span></p>
            <div className="mb-2 mt-4 border-y border-line py-3 text-sm">
              <p className="m-0 text-muted">Opção anual</p>
              <p className="mb-0 mt-1 font-bold">{annual.annualTotal} cobrados por ano</p>
              <p className="mb-0 mt-1 leading-5 text-muted">Economize {annual.annualSaving} ({discount}) em relação a 12 mensalidades.</p>
            </div>
            <PlanLimits plan={plan} />
            <div className="mt-auto grid gap-2 pt-5">
              <Link className={LANDING_PRIMARY + " text-center !text-sm"} to={commercialRequestPath(plan.id, "monthly")}>Registrar interesse no mensal</Link>
              <Link className={outline} to={commercialRequestPath(plan.id, "annual")}>Registrar interesse no anual</Link>
            </div>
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
      <article className="landing-plan-band mt-6">
        <div className="max-w-[56ch]">
          <h3 className="m-0 font-display text-2xl">Institucional <span className="ms-2 font-sans text-sm font-bold">Sob consulta</span></h3>
          <p className="mb-0 mt-2 leading-7 text-muted">Para dioceses, congregações e santuários. Conte como suas comunidades trabalham e quais necessidades a solução precisa atender.</p>
        </div>
        {institutionalHref && <a className={outline} href={institutionalHref}>Conversar sobre o Institucional</a>}
      </article>
    </div>
  </section>;
}

function PlanLimits({ plan }: { plan: CommercialPlan }) {
  return <dl className="mb-0 mt-3 grid gap-1 text-sm leading-6">
    {capacityRows.map(([id, name]) => <div key={id} className="flex flex-wrap justify-between gap-x-3">
      <dt className="font-semibold">{name}</dt>
      <dd className="m-0 text-muted">{capacityLabel(plan, id)}</dd>
    </div>)}
  </dl>;
}
