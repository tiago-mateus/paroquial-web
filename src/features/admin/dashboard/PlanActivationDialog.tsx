import { useState } from "react";
import { Check, Globe } from "lucide-react";
import type { CommercialPlan } from "../../marketing/commercialCatalog";
import { SignupPayment } from "../../subscription/SignupJourney";
import { PublicDialog } from "../../../shared/components/PublicDialog";
import { buttonClasses } from "../../../shared/styles/controls";

export type ActivationItem = { id: string; label: string; done: boolean };

/** Última etapa da onboarding quando um plano pago foi escolhido: compacto, sem scroll desnecessário e com estado dinâmico. */
export function PlanActivationDialog({ slug, planLabel, selection, items, offers, onClose, onUseFree, onPublish, publishing }: {
  slug: string;
  planLabel: string;
  selection: { plan: "premium" | "pro"; cycle: "monthly" | "annual" };
  items: readonly ActivationItem[];
  offers: readonly CommercialPlan[];
  onClose: () => void;
  onUseFree: () => void;
  onPublish: () => void;
  publishing: boolean;
}) {
  const [paymentState, setPaymentState] = useState<"loading" | "error" | "checkout" | "pending" | "active">("loading");
  const completed = items.filter((item) => item.done);
  const title =
    paymentState === "active"
      ? "Assinatura ativada!"
      : paymentState === "pending"
        ? "Acompanhe seu pagamento"
        : "Seu site está quase no ar!";
  const description =
    paymentState === "active"
      ? "Tudo pronto para colocar o site da paróquia no ar."
      : paymentState === "pending"
        ? "Você pode preparar seu site enquanto o pagamento é confirmado."
        : `Ative o plano ${planLabel} para concluir. Seu progresso está salvo.`;

  return (
    <PublicDialog
      open
      blurBackdrop
      onClose={publishing ? () => undefined : onClose}
      title={title}
      description={description}
      closeLabel="Fechar e decidir depois"
    >
      <div className="grid gap-3.5 px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3">
        {completed.length > 0 && paymentState !== "active" ? (
          <ul aria-label="Etapas concluídas" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {completed.map((item) => (
              <li
                key={item.id}
                className="inline-flex items-center gap-1 rounded-full bg-selection px-2.5 py-1 text-[11px] font-semibold text-primary"
              >
                <Check size={12} strokeWidth={2.75} aria-hidden="true" />
                {item.label}
              </li>
            ))}
          </ul>
        ) : null}

        <SignupPayment
          key={`${slug}:${planLabel}`}
          slug={slug}
          offers={offers}
          compact
          initialSelection={selection}
          onStateChange={setPaymentState}
          onDismiss={onClose}
          onContinue={onUseFree}
          welcome={
            <div className="mt-4 grid gap-3">
              <p className="m-0 text-sm font-semibold text-primary">Plano ativado! Agora você já pode publicar seu site.</p>
              <button type="button" disabled={publishing} className={`${buttonClasses.primary.lg} w-full`} onClick={onPublish}>
                <Globe size={18} aria-hidden="true" />{publishing ? "Publicando…" : "Publicar site da paróquia"}
              </button>
            </div>
          }
        />
      </div>
    </PublicDialog>
  );
}
