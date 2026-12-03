import { ArrowRight, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { launchMode } from "../../shared/launchMode";
import { LANDING_CONTAINER, LANDING_PRIMARY, LANDING_TITLE } from "./landingStyles";
import { PlanBenefits } from './PlanBenefits';
import { getPlanDetails } from './planPresentation';
import { money, plans, type PlanId } from './offer';

export function PlanPricing({ onSelect }: { onSelect: (plan: PlanId) => void }) {
  return <section id="planos" aria-labelledby="titulo-planos" className="landing-pricing scroll-mt-24 py-16 md:py-24">
    <div className={LANDING_CONTAINER}>
      <div className="mb-8 flex flex-col gap-5 lg:mb-10 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <div className="max-w-2xl">
          <h2 id="titulo-planos" className={LANDING_TITLE}>Planos mensais</h2>
          <p className="mb-0 mt-4 max-w-[55ch] text-base leading-7 text-muted">Compare os recursos e os limites de eventos e canais.</p>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
        <div className="max-w-[72ch] text-sm leading-6 text-muted">
          <p id="condicoes-planos" className="m-0">{launchMode ? "A solicitação não gera cobrança. Depois de revisar os dados, você pode enviar a mensagem pelo WhatsApp e combinar a confirmação e o pagamento com o atendimento." : "Confira o resumo e os termos antes de pagar."} Cobrança mensal com renovação automática. Recursos em definição não estão incluídos na contratação.</p>
          <div className="flex flex-wrap gap-x-4 font-semibold text-primary">
            <Link to="/termos" className="inline-flex min-h-11 items-center underline">Termos</Link>
            <Link to="/privacidade" className="inline-flex min-h-11 items-center underline">Privacidade</Link>
          </div>
        </div>
        <a href="#assinatura" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-1 text-sm font-semibold text-primary hover:underline"><MessageCircle size={18} aria-hidden="true" />Ajuda para escolher<ArrowRight size={16} aria-hidden="true" /></a>
      </div>

      <div className="landing-plan-grid grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const { capacities } = getPlanDetails(plan);
          const featured = Boolean(plan.popular);
          return <article key={plan.id} aria-labelledby={`plano-${plan.id}`} aria-describedby="condicoes-planos" className={`landing-plan flex min-w-0 flex-col overflow-hidden rounded-2xl border ${featured ? 'landing-plan-featured border-primary bg-surface text-ink' : 'border-line bg-surface text-ink'}`}>
            <div className="px-5 pb-5 pt-6 xl:px-7 xl:pt-7">
              <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
                <h3 id={`plano-${plan.id}`} className="m-0 font-sans text-xl font-bold leading-tight">{plan.name}</h3>
              </div>
              <p className="mb-0 mt-3 text-sm leading-6 text-muted lg:min-h-14">{plan.description}</p>
              <div className="mt-5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <strong className="text-[40px] font-semibold leading-tight tracking-tight tabular-nums lg:text-[44px]">{money(plan.monthly)}</strong>
                <span className="text-sm text-muted">/mês</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col border-t border-line px-5 py-5 xl:px-7">
              <dl className="m-0 grid gap-2">
                {capacities.map(({ label }) => <div key={label} className="text-sm font-semibold leading-6"><dt className="sr-only">{label.toLowerCase().includes('links') ? 'Limite de links' : 'Limite mensal de eventos'}</dt><dd className="m-0 flex items-start gap-2"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />{label}</dd></div>)}
              </dl>
              <p className="mb-3 mt-5 text-sm font-semibold text-muted">{plan.id === 'pro' ? 'Recursos do portal' : 'Recursos incluídos'}</p>
              <PlanBenefits plan={plan} resourcesOnly />
              <div className="mt-auto pt-5">
                <Link to={`/assinar?plano=${plan.id}`} aria-describedby="condicoes-planos" onClick={() => onSelect(plan.id)} className={(featured ? LANDING_PRIMARY : "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 py-3 text-sm font-semibold text-primary hover:border-primary hover:bg-selection") + " w-full text-sm"}>{launchMode ? "Solicitar" : "Assinar"} {plan.name}<ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
            </div>
          </article>;
        })}
      </div>

    </div>
  </section>;
}
