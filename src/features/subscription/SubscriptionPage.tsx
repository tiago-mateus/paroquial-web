import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { money, plans } from "../marketing/offer";
import { BoletoPayment, PixPayment, ReceiptHistory } from "./PaymentDocuments";
import { UpgradeCheckoutForm } from "./UpgradeCheckoutForm";
import { PlanBenefits } from "../marketing/PlanBenefits";
import { AdminPage, AdminPageContent, AdminSurface } from "../admin/AdminPage";
import { AdminPageHeader } from "../admin/AdminPageHeader";
import { AdminErrorState, AdminLoadingState } from "../admin/AdminStates";
import { buttonClasses } from "../../shared/styles/controls";
import {
  cancelSubscription,
  createBillingPortal,
  getSubscription,
  paymentDestination,
  subscriptionError,
  type Subscription,
} from "./subscription.api";

function statusCopy(data: Subscription) {
  if (data.status === "pending") return { urgent: false, badge: "Aguardando pagamento", badgeClass: "bg-warning/10 text-warning", dateLabel: "Status", action: "Abrir fatura", message: "Conclua o pagamento para liberar os recursos do seu plano." };
  if (data.status === "past_due") return { urgent: true, badge: "Pagamento pendente", badgeClass: "bg-danger/10 text-danger", dateLabel: "Carência até", action: "Regularizar pagamento", message: "O último pagamento venceu. Regularize o pagamento para manter os recursos do seu plano sem interrupção." };
  if (data.status === "canceled") return { urgent: true, badge: "Encerrada", badgeClass: "bg-canvas text-muted", dateLabel: "Encerrada em", action: "Escolher um plano", message: "A assinatura foi encerrada. Os dados da paróquia continuam guardados." };
  if (data.cancelAtPeriodEnd) return { urgent: false, badge: "Cancelamento agendado", badgeClass: "bg-warning/10 text-warning", dateLabel: "Acesso até", action: "Manter assinatura", message: "O acesso continua até o fim do período pago. Não haverá novas cobranças." };
  return { urgent: false, badge: "Ativa", badgeClass: "bg-success/10 text-success", dateLabel: "Próxima cobrança", action: "Cancelar assinatura", message: "" };
}

export function SubscriptionPage() {
  const { tenantSlug = "" } = useParams();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["subscription", tenantSlug], queryFn: () => getSubscription(tenantSlug), retry: false, refetchInterval: q => q.state.data?.status === "pending" ? 15000 : false });
  const [pending, setPending] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function openInvoice(url: string) {
    try { window.location.assign(paymentDestination(url)); }
    catch (failure) { setError(subscriptionError(failure)); }
  }
  async function openPortal() {
    if (inFlight.current) return;
    inFlight.current = true; setPending(true); setError("");
    try { window.location.assign(await createBillingPortal(tenantSlug)); }
    catch (failure) { setError(subscriptionError(failure)); }
    finally { inFlight.current = false; setPending(false); }
  }
  async function handleCancel() {
    if (inFlight.current) return;
    inFlight.current = true; setPending(true); setError("");
    try {
      await cancelSubscription(tenantSlug);
      setConfirmCancel(false);
      await client.invalidateQueries({ queryKey: ["subscription", tenantSlug] });
    } catch (failure) { setError(subscriptionError(failure)); }
    finally { inFlight.current = false; setPending(false); }
  }

  const data = query.data;
  const plan = plans.find((item) => item.id === data?.planId);
  const status = data ? statusCopy(data) : undefined;
  const intervalLabel = data?.price.interval === "year" ? "/ano" : "/mês";
  const displayDate = data?.status === "past_due" ? data.gracePeriodEndsAt ?? data.currentPeriodEnd : data?.currentPeriodEnd;
  const usesAsaasActions = Boolean(data?.lastInvoiceUrl || data?.cycle);
  const showUpgrade = query.isSuccess && (!data || data.status === "canceled");

  return (
    <AdminPage header={<AdminPageHeader title="Minha assinatura" description="Consulte seu plano e gerencie os pagamentos." />}>
      <AdminPageContent width="narrow">
        {query.isPending ? (
          <AdminLoadingState label="Carregando assinatura…" variant="form" />
        ) : query.isError ? (
          <AdminErrorState title="Não foi possível consultar a assinatura desta paróquia." onRetry={() => void query.refetch()} />
        ) : showUpgrade ? (
          <UpgradeCheckoutForm tenantSlug={tenantSlug} />
        ) : data && plan && status ? (
          <>
            {data.demo ? <p className="mt-0 text-sm leading-6 text-muted">Assinatura de demonstração. Nenhuma cobrança real.</p> : null}
            <AdminSurface className="!p-0">
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="m-0 font-display text-3xl font-medium">Plano {plan.name}</h2>
                    <p className="mb-0 mt-2 text-base leading-6 text-muted">{plan.description}</p>
                  </div>
                  <span className={`inline-flex min-h-8 items-center rounded-full px-3 text-[13px] font-bold ${status.badgeClass}`}>{status.badge}</span>
                </div>
                <p className="mb-0 mt-4 text-3xl font-extrabold tabular-nums">
                  {money(data.price.amount / 100)}
                  <span className="text-base font-normal text-muted"> {intervalLabel}</span>
                </p>
                {displayDate ? (
                  <p className="mb-0 mt-1 text-sm leading-6 text-muted">
                    {status.dateLabel}: <strong className="font-semibold text-ink">{new Date(displayDate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</strong>
                  </p>
                ) : null}
                {status.message ? (
                  <p className={`mb-0 mt-4 rounded-xl px-4 py-3 text-[15px] leading-6 ${status.urgent ? "bg-danger/10 text-danger" : "bg-selection/60 text-ink"}`}>
                    {status.message}
                  </p>
                ) : null}
              </div>
              <div className="border-t border-line p-5 sm:p-6">
                <h3 className="m-0 text-sm font-bold">Incluído no seu plano</h3>
                <div className="mt-4"><PlanBenefits plan={plan} columns /></div>
              </div>
              <div className="border-t border-line p-5 sm:p-6">
                {data.canManage ? (
                  <>
                    {(data.status === "pending" || data.status === "past_due") && <PixPayment tenantSlug={tenantSlug} />}
                    {(data.status === "pending" || data.status === "past_due") ? (
                      <BoletoPayment tenantSlug={tenantSlug} fallback={data.lastInvoiceUrl && <button className={`${buttonClasses.primary.md} w-full sm:w-auto`} type="button" onClick={() => void openInvoice(data.lastInvoiceUrl!)}>
                        {status.action}
                        <ExternalLink size={16} aria-hidden="true" />
                      </button>} />
                    ) : usesAsaasActions && data.status === "active" && !data.cancelAtPeriodEnd ? (
                      confirmCancel ? (
                        <div role="alertdialog" aria-labelledby="cancel-subscription-title" className="grid gap-3 rounded-xl border border-line p-4">
                          <p id="cancel-subscription-title" className="m-0 text-sm font-bold">Agendar cancelamento ao fim do período pago?</p>
                          <p className="m-0 text-sm leading-6 text-muted">Não haverá novas cobranças e os dados da paróquia continuam guardados.</p>
                          <div className="flex flex-wrap gap-2">
                            <button className={buttonClasses.secondary.md} type="button" disabled={pending} onClick={() => setConfirmCancel(false)}>Manter assinatura</button>
                            <button className={buttonClasses.primary.md} type="button" disabled={pending} onClick={() => void handleCancel()}>{pending ? "Cancelando…" : "Confirmar cancelamento"}</button>
                          </div>
                        </div>
                      ) : (
                        <button className={`${buttonClasses.secondary.md} w-full sm:w-auto`} type="button" onClick={() => setConfirmCancel(true)}>Cancelar assinatura</button>
                      )
                    ) : !usesAsaasActions ? (
                      <button className={`${buttonClasses.primary.md} w-full sm:w-auto`} type="button" disabled={pending} onClick={() => void openPortal()}>
                        {pending ? "Abrindo…" : status.action}
                        <ExternalLink size={16} aria-hidden="true" />
                      </button>
                    ) : null}
                    <p className="mb-0 mt-3 text-sm leading-6 text-muted">Pagamentos via Pix, boleto ou cartão de crédito processados com segurança pelo Asaas.</p>
                  </>
                ) : (
                  <p className="m-0 text-sm leading-6 text-muted">Somente quem contratou a assinatura pode alterá-la. Peça a essa pessoa para entrar no Paroquial com o próprio e-mail e acessar esta página.</p>
                )}
                {error ? <p role="alert" className="mb-0 mt-3 text-sm font-semibold text-danger">{error}</p> : null}
              </div>
            </AdminSurface>
          </>
        ) : null}
        {query.isSuccess && <ReceiptHistory tenantSlug={tenantSlug} />}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <Link to={`/${tenantSlug}/admin`} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary">Voltar ao início</Link>
          {data && plan && status ? (
            <Link to="/#planos" target="_blank" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary">
              Comparar os planos
              <ExternalLink size={14} aria-hidden="true" />
              <span className="sr-only"> (abre em nova aba)</span>
            </Link>
          ) : null}
        </div>
      </AdminPageContent>
    </AdminPage>
  );
}
