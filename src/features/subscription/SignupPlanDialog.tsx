import { ArrowRight, Check, ChevronRight } from "lucide-react";
import { PublicDialog } from "../../shared/components/PublicDialog";
import { commercialPrice, type CommercialPlan } from "../marketing/commercialCatalog";
import { bigButtonClass } from "./SubscriptionShell";

const summaries = {
  free: "Site da Matriz, horários de missa e contatos oficiais.",
  premium: "Capelas, agenda ilimitada, campanhas e estatísticas.",
  pro: "Igrejas ilimitadas e suporte prioritário.",
} satisfies Record<CommercialPlan["id"], string>;

export function SignupPlanDialog({ offers, onClose, onSelect }: {
  offers: readonly CommercialPlan[];
  onClose: () => void;
  onSelect: (plan: CommercialPlan["id"]) => void;
}) {
  return (
    <PublicDialog
      open
      onClose={onClose}
      title="Escolha como começar"
      description="Escolha o plano que atende à sua comunidade. Você poderá alterar sua escolha durante o cadastro."
      closeLabel="Fechar e continuar com o cadastro gratuito"
    >
      <div className="grid gap-3 px-4 pt-3 sm:px-5">
        {offers.map(plan => {
          const free = plan.id === "free";
          const price = commercialPrice(plan, "monthly");
          const content = <>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-base font-bold text-ink">{plan.name}</strong>
                {free && <Check size={15} strokeWidth={2.5} className="text-primary" aria-hidden="true" />}
              </div>
              <p className="mb-0 mt-1 text-sm leading-5 text-muted">{summaries[plan.id]}</p>
            </div>
            <span className="shrink-0 text-right text-sm font-bold text-ink tabular-nums">
              {free ? <>R$ 0<span className="block text-xs font-normal text-muted">Sem cartão</span></> : <>{price.equivalent}<span className="text-xs font-normal text-muted">/mês</span><span className="block text-xs font-normal text-muted">ou {price.annualTotal}/ano</span></>}
            </span>
          </>;
          return free ? (
            <div key={plan.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-primary/40 bg-selection/45 p-4">
              {content}
            </div>
          ) : (
            <button key={plan.id} type="button" onClick={() => onSelect(plan.id)}
              aria-label={`Escolher plano ${plan.name}, ${price.equivalent} por mês`}
              className="flex min-h-12 w-full min-w-0 items-center gap-2 rounded-xl border border-control-border bg-surface p-3 text-left hover:border-primary/40 hover:bg-selection/40 focus-visible:outline-2 focus-visible:outline-focus sm:p-4">
              {content}<ChevronRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <div className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-4 sm:px-5">
        <button type="button" className={bigButtonClass} onClick={() => onSelect("free")}>
          Continuar gratuitamente <ArrowRight size={18} aria-hidden="true" />
        </button>
        <p className="mb-0 mt-2 text-center text-xs text-muted">Sem cartão de crédito. Sem cobrança.</p>
      </div>
    </PublicDialog>
  );
}
