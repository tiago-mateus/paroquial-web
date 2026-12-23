import { Check, CreditCard, ExternalLink, FileText, LockKeyhole, QrCode } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { commercialPlans, commercialPrice, type CommercialCycle, type CommercialPlan } from "../marketing/commercialCatalog";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { BillingCycleToggle } from "./SignupJourney";
import { createSubscriptionCheckout, subscriptionError } from "./subscription.api";
import { bigButtonClass, Failure, fieldClass, FormField } from "./SubscriptionShell";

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

export function UpgradeCheckoutForm({ tenantSlug, offers, onInvoice, onBusy, initialSelection, compact = false }: {
  tenantSlug: string;
  offers?: readonly CommercialPlan[];
  onInvoice?: (invoice: string | null) => void;
  onBusy?: (busy: boolean) => void;
  /** Plano e ciclo já escolhidos antes (por exemplo no cadastro); tem prioridade sobre os parâmetros da URL. */
  initialSelection?: { plan: "premium" | "pro"; cycle: CommercialCycle };
  /** Layout enxuto para uso dentro de modais sem alterar a URL da página. */
  compact?: boolean;
}) {
  const locked = useRef(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPlan = initialSelection?.plan ?? (searchParams.get("plano") === "pro" ? "pro" : "premium");
  const initialCycle: CommercialCycle = initialSelection?.cycle ?? (searchParams.get("ciclo") === "monthly" ? "monthly" : "annual");
  const paidPlans = (offers ?? commercialPlans).filter((item) => item.id === "premium" || item.id === "pro");
  const [selectedPlan, setSelectedPlan] = useState<"premium" | "pro">(initialPlan);
  const [cycle, setCycle] = useState<CommercialCycle>(initialCycle);
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [phone, setPhone] = useState("");
  const [showPhone, setShowPhone] = useState(!compact);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [cpfCnpjError, setCpfCnpjError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    const digits = cpfCnpj.replace(/\D/g, "");
    if (digits.length !== 11 && digits.length !== 14) {
      setCpfCnpjError("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.");
      document.getElementById("checkout-cpf-cnpj")?.focus();
      return;
    }
    locked.current = true;
    onBusy?.(true);
    setSubmitting(true);
    setCpfCnpjError("");
    setError("");
    trackProductEvent("checkout_started", { plan: selectedPlan, cycle });
    trackProductEvent("upgrade_started", { targetPlan: selectedPlan, cycle });
    try {
      const result = await createSubscriptionCheckout(tenantSlug, {
        planId: selectedPlan,
        cycle,
        cpfCnpj: digits,
        phone: phone.trim() || undefined,
      });
      if (result.status === "pending") trackProductEvent("payment_pending", { plan: selectedPlan, cycle });
      if (onInvoice) {
        onInvoice(result.invoiceUrl);
      } else if (result.invoiceUrl) {
        window.location.assign(result.invoiceUrl);
      } else {
        setError("Cobrança criada, mas o link da fatura ainda não está disponível. Atualize em instantes.");
      }
    } catch (failure) {
      if (onInvoice && failure && typeof failure === "object" && "code" in failure &&
          (failure.code === "PAYMENT_PENDING" || failure.code === "ALREADY_ACTIVE")) {
        onInvoice(null);
        return;
      }
      if (failure && typeof failure === "object" && "fields" in failure && failure.fields && typeof failure.fields === "object") {
        const firstFieldMessage = Object.values(failure.fields as Record<string, string[]>)
          .flat()
          .find((item) => typeof item === "string" && item.trim().length > 0);
        if (firstFieldMessage) {
          setError(firstFieldMessage);
          return;
        }
      }
      setError(
        failure && typeof failure === "object" && "message" in failure
          ? String(failure.message)
          : subscriptionError(failure),
      );
    } finally {
      locked.current = false;
      onBusy?.(false);
      setSubmitting(false);
    }
  }

  function choose(plan: "premium" | "pro", nextCycle: CommercialCycle) {
    if (locked.current) return;
    setSelectedPlan(plan);
    setCycle(nextCycle);
    if (onInvoice && !compact) setSearchParams({ plano: plan, ciclo: nextCycle }, { replace: true });
  }

  const chosenPlan = paidPlans.find((item) => item.id === selectedPlan) ?? paidPlans[0];
  const activePrice = commercialPrice(chosenPlan, cycle);

  return (
    <section aria-label="Plano e dados de cobrança" className={`grid ${compact ? "gap-3" : "gap-4"}`}>
      {compact ? (
        <BillingCycleToggle
          cycle={cycle}
          annualLabel="Anual · economize"
          onChange={(nextCycle) => choose(selectedPlan, nextCycle)}
        />
      ) : (
        <div className="grid gap-2 min-[420px]:flex min-[420px]:items-center min-[420px]:justify-between">
          <span className="text-sm font-semibold text-ink">Plano e ciclo de cobrança</span>
          <BillingCycleToggle
            cycle={cycle}
            onChange={(nextCycle) => choose(selectedPlan, nextCycle)}
          />
        </div>
      )}

      <form noValidate onSubmit={(event) => void handleSubmit(event)} className={`grid ${compact ? "gap-3" : "gap-4"}`}>
        <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Planos disponíveis">
          {paidPlans.map((item) => {
            const active = selectedPlan === item.id;
            const price = commercialPrice(item, cycle);
            return (
              <label
                key={item.id}
                className={`flex min-w-0 cursor-pointer flex-col gap-1 rounded-xl border p-3 transition-all duration-200 active:scale-[0.99] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-focus motion-reduce:transition-none sm:p-4 ${active ? "border-primary bg-selection/55 shadow-xs" : "border-line bg-surface hover:border-primary/40 hover:bg-canvas"}`}
              >
                <input
                  type="radio"
                  name="upgrade-plan"
                  value={item.id}
                  checked={active}
                  onChange={() => choose(item.id === "pro" ? "pro" : "premium", cycle)}
                  className="sr-only"
                />
                <div className="flex items-center justify-between gap-2">
                  <strong className="font-display text-lg font-medium text-ink sm:text-xl">{item.name}</strong>
                  {active ? (
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-white">
                      <Check size={13} aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <p className="m-0 text-lg font-extrabold tabular-nums text-ink sm:text-2xl">
                  {price.equivalent}
                  <span className="text-xs font-normal text-muted"> /mês</span>
                </p>
                <p className="m-0 text-[11px] leading-snug tabular-nums text-muted">
                  {cycle === "annual" ? `${price.annualTotal} por ano` : "Cobrado mensalmente"}
                </p>
              </label>
            );
          })}
        </div>

        <div className={`grid gap-x-3 [&>div:last-child]:mb-0 ${compact ? "gap-y-1" : "pt-1 sm:grid-cols-2 sm:[&>div]:mb-0"}`}>
          <FormField
            id="checkout-cpf-cnpj"
            label="CPF ou CNPJ"
            hint={compact ? "Usado apenas para emissão da fatura." : undefined}
            error={cpfCnpjError || undefined}
          >
            <input
              id="checkout-cpf-cnpj"
              type="text"
              inputMode="numeric"
              required
              value={cpfCnpj}
              aria-invalid={Boolean(cpfCnpjError) || undefined}
              aria-describedby={cpfCnpjError ? "checkout-cpf-cnpj-error" : compact ? "checkout-cpf-cnpj-hint" : undefined}
              onChange={(event) => {
                setCpfCnpj(formatCpfCnpj(event.target.value));
                if (cpfCnpjError) setCpfCnpjError("");
                if (error) setError("");
              }}
              placeholder="000.000.000-00"
              className={fieldClass}
            />
          </FormField>
          {showPhone ? (
            <FormField id="checkout-phone" label="Telefone (opcional)">
              <input
                id="checkout-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="(00) 00000-0000"
                className={fieldClass}
              />
            </FormField>
          ) : (
            <button
              type="button"
              onClick={() => setShowPhone(true)}
              className="inline-flex min-h-9 w-fit items-center rounded-lg px-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus"
            >
              + Adicionar telefone (opcional)
            </button>
          )}
        </div>

        {!compact ? (
          <dl aria-live="polite" className="m-0 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-selection/45 p-4">
            <dt className="min-w-0 text-xs text-muted">
              <span className="block text-sm font-semibold text-ink">Valor da fatura</span>
              <span>{chosenPlan.name} · {cycle === "annual" ? "Anual" : "Mensal"}</span>
            </dt>
            <dd className="m-0 shrink-0 text-lg font-extrabold tabular-nums text-ink">
              {cycle === "annual" ? activePrice.annualTotal : activePrice.equivalent}
              <span className="text-xs font-normal text-muted">{cycle === "annual" ? "/ano" : "/mês"}</span>
            </dd>
          </dl>
        ) : null}

        <Failure message={error} />

        <button
          type="submit"
          disabled={submitting}
          className={`${bigButtonClass} shadow-xs transition-all hover:shadow-sm active:scale-[0.985]`}
        >
          {submitting
            ? "Gerando fatura no Asaas…"
            : `Gerar fatura · ${cycle === "annual" ? activePrice.annualTotal : `${activePrice.equivalent}/mês`}`}
          <ExternalLink size={16} aria-hidden="true" />
        </button>

        <div className="grid gap-2 pt-0.5 text-center">
          <div aria-label="Formas de pagamento aceitas" className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-muted">
            <span className="inline-flex items-center gap-1"><QrCode size={13} aria-hidden="true" className="text-primary" />Pix</span>
            <span className="inline-flex items-center gap-1"><CreditCard size={13} aria-hidden="true" className="text-primary" />Cartão</span>
            <span className="inline-flex items-center gap-1"><FileText size={13} aria-hidden="true" className="text-primary" />Boleto</span>
          </div>
          <p className="m-0 flex items-center justify-center gap-1.5 text-xs text-muted">
            <LockKeyhole size={12} aria-hidden="true" className="shrink-0" />
            <span>Fatura segura via Asaas · Cancele quando quiser</span>
          </p>
        </div>
      </form>
    </section>
  );
}
