import { Check, CircleAlert, ExternalLink } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { commercialPlans, commercialPrice, type CommercialCycle, type CommercialPlan } from "../marketing/commercialCatalog";
import { AdminSurface } from "../admin/AdminPage";
import { buttonClasses } from "../../shared/styles/controls";
import { fieldClassName, labelClassName } from "../admin/AdminFormStyles";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { createSubscriptionCheckout, subscriptionError } from "./subscription.api";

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

export function UpgradeCheckoutForm({ tenantSlug, offers, onInvoice, onBusy }: {
  tenantSlug: string;
  offers?: readonly CommercialPlan[];
  onInvoice?: (invoice: string | null) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const locked = useRef(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPlan = searchParams.get("plano") === "pro" ? "pro" : "premium";
  const initialCycle: CommercialCycle = searchParams.get("ciclo") === "monthly" ? "monthly" : "annual";
  const paidPlans = (offers ?? commercialPlans).filter((item) => item.id === "premium" || item.id === "pro");
  const [selectedPlan, setSelectedPlan] = useState<"premium" | "pro">(initialPlan);
  const [cycle, setCycle] = useState<CommercialCycle>(initialCycle);
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (locked.current) return;
    const digits = cpfCnpj.replace(/\D/g, "");
    if (digits.length !== 11 && digits.length !== 14) {
      setError("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.");
      return;
    }
    locked.current = true;
    onBusy?.(true);
    setSubmitting(true);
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
    if (onInvoice) setSearchParams({ plano: plan, ciclo: nextCycle }, { replace: true });
  }

  const chosenPlan = paidPlans.find((item) => item.id === selectedPlan) ?? paidPlans[0];
  const activePrice = commercialPrice(chosenPlan, cycle);

  return (
    <AdminSurface>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="m-0 font-display text-2xl font-medium">Escolha seu plano</h2>
          <p className="mb-0 mt-1 text-sm text-muted">
            Preços de lançamento. Pague com Pix, boleto ou cartão de crédito direto na fatura segura do Asaas.
          </p>
        </div>
        <div role="group" aria-label="Ciclo de cobrança" className="inline-flex rounded-xl border border-line bg-canvas p-1">
          <button
            type="button"
            aria-pressed={cycle === "annual"}
            onClick={() => choose(selectedPlan, "annual")}
            className={`min-h-9 rounded-lg px-3 text-xs font-bold transition-colors ${cycle === "annual" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
          >
            Anual
          </button>
          <button
            type="button"
            aria-pressed={cycle === "monthly"}
            onClick={() => choose(selectedPlan, "monthly")}
            className={`min-h-9 rounded-lg px-3 text-xs font-bold transition-colors ${cycle === "monthly" ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
          >
            Mensal
          </button>
        </div>
      </div>

      <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Planos disponíveis">
          {paidPlans.map((item) => {
            const active = selectedPlan === item.id;
            const price = commercialPrice(item, cycle);
            return (
              <label
                key={item.id}
                className={`flex focus-within:ring-2 focus-within:ring-primary min-w-0 cursor-pointer flex-col gap-1.5 rounded-2xl border p-2 sm:p-4 transition-colors ${active ? "border-primary bg-selection/55" : "border-line bg-surface hover:bg-canvas"}`}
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
                  <strong className="font-display text-lg font-medium sm:text-xl text-ink">{item.name}</strong>
                  {active ? (
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-white">
                      <Check size={13} aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <p className="m-0 text-lg font-extrabold sm:text-2xl tabular-nums text-ink">
                  {price.equivalent}
                  <span className="text-xs font-normal text-muted"> /mês</span>
                </p>
                <p className="m-0 hidden text-xs text-muted sm:block">{item.idealFor}</p>
              </label>
            );
          })}
        </div>

        <p className="m-0 rounded-xl bg-canvas p-3 text-sm leading-6 text-ink" aria-live="polite">
          <strong>{chosenPlan.name} · {cycle === "annual" ? activePrice.annualTotal + " por ano" : activePrice.equivalent + " por mês"}</strong>
          <br />{chosenPlan.description}
        </p>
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
            : `Gerar fatura · ${cycle === "annual" ? activePrice.annualTotal : `${activePrice.equivalent}/mês`}`}
          <ExternalLink size={16} aria-hidden="true" />
        </button>

        <p className="m-0 text-center text-xs text-muted">
          Sem fidelidade. Cancele quando quiser pelo próprio painel.
        </p>
      </form>
    </AdminSurface>
  );
}
