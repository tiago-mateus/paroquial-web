import { useState } from "react";
import { ArrowRight, Check, Globe } from "lucide-react";
import { Link } from "react-router-dom";
import type { CommercialPlan } from "../../marketing/commercialCatalog";
import { SignupPayment } from "../../subscription/SignupJourney";
import { PublicDialog } from "../../../shared/components/PublicDialog";
import { buttonClasses } from "../../../shared/styles/controls";

export type ActivationItem = { id: string; label: string; done: boolean };

function CompletedChips({ items }: { items: readonly ActivationItem[] }) {
  const completedCount = items.filter((item) => item.done).length;
  if (completedCount === 0) return null;
  const allDone = completedCount === items.length;
  return (
    <p className="m-0 inline-flex w-fit items-center gap-1.5 rounded-full bg-selection px-3 py-1 text-xs font-semibold text-primary">
      <Check size={13} strokeWidth={2.75} aria-hidden="true" />
      <span>{allDone ? `Tudo pronto · ${completedCount} de ${items.length} etapas` : `${completedCount} de ${items.length} etapas concluídas`}</span>
    </p>
  );
}

/** Modal de fechamento do plano Gratuito: celebra o progresso e deixa a publicação a um toque, sem pressão comercial. */
export function FreeReadyDialog({ slug, items, onClose, onPublish, publishing }: {
  slug: string;
  items: readonly ActivationItem[];
  onClose: () => void;
  onPublish: () => void;
  publishing: boolean;
}) {
  return (
    <PublicDialog
      open
      blurBackdrop
      onClose={publishing ? () => undefined : onClose}
      title="Seu site está pronto para ir ao ar!"
      description="Seu progresso está salvo. Publique agora para os fiéis acessarem os horários e contatos."
      closeLabel="Fechar e publicar depois"
    >
      <div className="grid gap-4 px-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3">
        <CompletedChips items={items} />
        <div className="grid gap-2">
          <button
            type="button"
            disabled={publishing}
            className={`${buttonClasses.primary.lg} w-full shadow-xs transition-all hover:shadow-sm active:scale-[0.985]`}
            onClick={onPublish}
          >
            <Globe size={18} aria-hidden="true" />
            {publishing ? "Publicando…" : "Publicar site da paróquia"}
          </button>
          <Link
            to={`/${slug}/admin/assinatura`}
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-muted transition-colors hover:bg-canvas hover:text-primary focus-visible:outline-2 focus-visible:outline-focus"
          >
            Conhecer planos Essencial e Pro
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </PublicDialog>
  );
}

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
        {paymentState !== "active" ? <CompletedChips items={items} /> : null}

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
