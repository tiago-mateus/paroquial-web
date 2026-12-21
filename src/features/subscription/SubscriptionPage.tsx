import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleAlert, ExternalLink } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { money, plans } from "../marketing/offer";
import { commercialPlans, commercialPrice, type CommercialCycle } from "../marketing/commercialCatalog";
import { PlanBenefits } from "../marketing/PlanBenefits";
import { AdminPage, AdminPageContent, AdminSurface } from "../admin/AdminPage";
import { AdminPageHeader } from "../admin/AdminPageHeader";
import { AdminErrorState, AdminLoadingState } from "../admin/AdminStates";
import { buttonClasses } from "../../shared/styles/controls";
import { fieldClassName, labelClassName } from "../admin/AdminFormStyles";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import {
  cancelSubscription,
  createBillingPortal,
  createSubscriptionCheckout,
  getSubscription,
  paymentDestination,
  subscriptionError,
  type Subscription,
} from "./subscription.api";

function statusCopy(data: Subscription) {
  if (data.status === "pending") return { urgent: false, badge: "Aguardando pagamento", badgeClass: "bg-warning/10 text-warning", dateLabel: "Status", action: "Abrir fatura", message: "Escolha Pix, boleto ou cartão na fatura do Asaas para liberar o plano." };
  if (data.status === "past_due") return { urgent: true, badge: "Pagamento pendente", badgeClass: "bg-danger/10 text-danger", dateLabel: "Carência até", action: "Regularizar pagamento", message: "O último pagamento venceu. Regularize na fatura para manter os recursos do seu plano sem interrupção." };
  if (data.status === "canceled") return { urgent: true, badge: "Encerrada", badgeClass: "bg-canvas text-muted", dateLabel: "Encerrada em", action: "Escolher um plano", message: "A assinatura foi encerrada. Os dados da paróquia continuam guardados." };
  if (data.cancelAtPeriodEnd) return { urgent: false, badge: "Cancelamento agendado", badgeClass: "bg-warning/10 text-warning", dateLabel: "Acesso até", action: "Manter assinatura", message: "O acesso continua até o fim do período pago. Não haverá novas cobranças." };
  return { urgent: false, badge: "Ativa", badgeClass: "bg-success/10 text-success", dateLabel: "Próxima cobrança", action: "Cancelar assinatura", message: "" };
}

function formatCpfCnpj(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return digits
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

function UpgradeCheckoutForm({ tenantSlug }: { tenantSlug: string }) {
  const paidPlans = commercialPlans.filter((item) => item.id === "premium" || item.id === "pro");
  const [selectedPlan, setSelectedPlan] = useState<"premium" | "pro">("premium");
  const [cycle, setCycle] = useState<CommercialCycle>("annual");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const digits = cpfCnpj.replace(/\D/g, "");
    if (digits.length !== 11 && digits.length !== 14) {
      setError("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.");
      return;
    }
    setSubmitting(true);
    setError("");
    trackProductEvent("upgrade_started", { targetPlan: selectedPlan, cycle });
    try {
      const result = await createSubscriptionCheckout(tenantSlug, {
        planId: selectedPlan,
        cycle,
        cpfCnpj: digits,
        phone: phone.trim() || undefined,
      });
      if (result.invoiceUrl) {
        window.location.assign(result.invoiceUrl);
      } else {
        setError("Cobrança criada, mas o link da fatura ainda não está disponível. Atualize em instantes.");
      }
    } catch (failure) {
      setError(
        failure && typeof failure === "object" && "message" in failure
          ? String(failure.message)
          : subscriptionError(failure),
      );
    } finally {
      setSubmitting(false);
    }
  }

  const chosenPlan = paidPlans.find((item) => item.id === selectedPlan) ?? paidPlans[0];
  const activePrice = commercialPrice(chosenPlan, cycle);

  return (
    <AdminSurface>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 font-display text-2xl font-medium">Escolha seu plano</h2>
          <p className="mb-0 mt-1 text-sm text-muted">
            Pague com Pix, boleto ou cartão de crédito direto na fatura segura do Asaas.
          </p>
        </div>
        <div role="group" aria-label="Ciclo de cobrança" className="inline-flex rounded-xl border border-line bg-canvas p-1">
          <button
            type="button"
            aria-pressed={cycle === "annual"}
            onClick={() => setCycle("annual")}
            className={`min-h-9 rounded-lg px-3 text-xs font-bold transition-colors ${cycle === "annual" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
          >
            Anual -18%
          </button>
          <button
            type="button"
            aria-pressed={cycle === "monthly"}
            onClick={() => setCycle("monthly")}
            className={`min-h-9 rounded-lg px-3 text-xs font-bold transition-colors ${cycle === "monthly" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
          >
            Mensal
          </button>
        </div>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Planos disponíveis">
          {paidPlans.map((item) => {
            const active = selectedPlan === item.id;
            const price = commercialPrice(item, cycle);
            return (
              <label
                key={item.id}
                className={`flex cursor-pointer flex-col gap-1.5 rounded-2xl border p-4 transition-colors ${active ? "border-primary bg-selection/55" : "border-line bg-surface hover:bg-canvas"}`}
              >
                <input
                  type="radio"
                  name="upgrade-plan"
                  value={item.id}
                  checked={active}
                  onChange={() => setSelectedPlan(item.id as "premium" | "pro")}
                  className="sr-only"
                />
                <div className="flex items-center justify-between gap-2">
                  <strong className="font-display text-xl font-medium text-ink">{item.name}</strong>
                  {active ? (
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-white">
                      <Check size={13} aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <p className="m-0 text-2xl font-extrabold tabular-nums text-ink">
                  {price.equivalent}
                  <span className="text-xs font-normal text-muted"> /mês</span>
                </p>
                <p className="m-0 text-xs text-muted">{item.idealFor}</p>
              </label>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelClassName}>
            CPF ou CNPJ
            <input
              type="text"
              inputMode="numeric"
              required
              value={cpfCnpj}
              onChange={(event) => {
                setCpfCnpj(formatCpfCnpj(event.target.value));
                if (error) setError("");
              }}
              placeholder="000.000.000-00"
              className={fieldClassName}
            />
          </label>
          <label className={labelClassName}>
            Telefone <span className="font-normal text-muted">(opcional)</span>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="(00) 00000-0000"
              className={fieldClassName}
            />
          </label>
        </div>

        {error ? (
          <p role="alert" className="m-0 flex items-start gap-2 rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
            <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className={`${buttonClasses.primary.md} w-full`}
        >
          {submitting
            ? "Gerando fatura no Asaas…"
            : `Ir para pagamento · ${cycle === "annual" ? activePrice.annualTotal : `${activePrice.equivalent}/mês`}`}
          <ExternalLink size={16} aria-hidden="true" />
        </button>

        <p className="m-0 text-center text-xs text-muted">
          Sem fidelidade. Cancele quando quiser pelo próprio painel.
        </p>
      </form>
    </AdminSurface>
  );
}

export function SubscriptionPage() {
  const { tenantSlug = "" } = useParams();
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["subscription", tenantSlug], queryFn: () => getSubscription(tenantSlug), retry: false });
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
                    {(data.status === "pending" || data.status === "past_due") && data.lastInvoiceUrl ? (
                      <button className={`${buttonClasses.primary.md} w-full sm:w-auto`} type="button" onClick={() => void openInvoice(data.lastInvoiceUrl!)}>
                        {status.action}
                        <ExternalLink size={16} aria-hidden="true" />
                      </button>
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
