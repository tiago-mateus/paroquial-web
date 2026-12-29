import { ExternalLink, MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { commercialCycles, commercialPrice, cycleLabels } from "../marketing/commercialCatalog";
import { useCommercialCatalog } from "../marketing/catalog.api";
import { money, plans } from "../marketing/offer";
import { planIdSchema } from "./subscription.api";
import { bigButtonClass, fieldClass, FormField, outlineClass, SubscriptionShell } from "./SubscriptionShell";
import { SignupSelect } from "./SignupSelect";

const WHATSAPP_NUMBER = "5585992180534";

const requestSchema = z.object({
  contact: z.string().trim().min(2, "Informe o seu nome.").max(120),
  parishCity: z.string().trim().min(3, "Informe o nome da paróquia e a cidade.").max(160),
  plan: planIdSchema.or(z.literal("free")),
});

type Draft = z.infer<typeof requestSchema>;

const planOptions = plans
  .filter((plan) => plan.id !== "basic")
  .map((plan) => ({
    value: plan.id,
    label: `${plan.name} · ${money(plan.monthly)}/mês`,
  }));

export function LaunchSignupPage({ commercial = false }: { commercial?: boolean }) {
  useDocumentTitle(commercial ? "Ativar plano" : "Solicitar assinatura", "Paroquial");
  const { plans: commercialPlans } = useCommercialCatalog();
  const [params] = useSearchParams();
  const cycle = z.enum(commercialCycles).catch("annual").parse(params.get("ciclo"));
  const rawPlan = params.get("plano") === "basic" ? "premium" : params.get("plano");
  const [draft, setDraft] = useState<Draft>({
    contact: "",
    parishCity: "",
    plan: (commercial ? requestSchema.shape.plan : planIdSchema).catch("premium").parse(rawPlan),
  });
  const [review, setReview] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});

  const chosenId = (review ?? draft).plan === "basic" ? "premium" : (review ?? draft).plan;
  const options = commercial
    ? commercialPlans.map((plan) => ({ value: plan.id, label: plan.name }))
    : planOptions;
  const proposal = commercialPlans.find((item) => item.id === chosenId) ?? commercialPlans[1];
  const currentOffer = plans.find((item) => item.id === chosenId);
  const price = commercialPrice(proposal, cycle);
  const proposalPrice =
    proposal.monthly === 0
      ? "Sem mensalidade"
      : cycle === "annual"
        ? `${price.equivalent}/mês (${price.annualTotal}/ano)`
        : `${price.equivalent}/mês`;
  const selection = commercial
    ? `${proposal.name} (${cycleLabels[cycle]}) · ${proposalPrice}`
    : `${currentOffer!.name} · ${money(currentOffer!.monthly)}/mês`;

  function change<Key extends keyof Draft>(key: Key, value: Draft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = requestSchema.safeParse(draft);
    if (result.success) {
      setReview(result.data);
      return;
    }
    const next = Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]));
    const form = event.currentTarget;
    flushSync(() => setErrors(next));
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  const details = review
    ? [
        ["Plano escolhido", selection],
        ["Responsável", review.contact],
        ["Paróquia / Cidade", review.parishCity],
      ]
    : [];

  const reviewMessage = [
    "Olá! Gostaria de ativar o Paroquial para a nossa paróquia.",
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
  ].join("\n");
  const reviewWhatsapp = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(reviewMessage)}`;

  const directMessage = `Olá! Tenho interesse no plano ${selection} do Paroquial e gostaria de conversar sobre a ativação para a minha paróquia.`;
  const directWhatsapp = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(directMessage)}`;

  const focusGlowClass = "transition-shadow duration-200 focus:shadow-[0_0_0_4px_rgb(23_101_77/0.12)] motion-reduce:transition-none";
  const formReady = draft.contact.trim().length >= 2 && draft.parishCity.trim().length >= 3;

  return (
    <SubscriptionShell compact signedIn>
      <h1
        id="launch-title"
        key={review ? "review" : "form"}
        ref={(element) => {
          if (review) element?.focus();
        }}
        tabIndex={-1}
        className="m-0 animate-motion-title font-display text-3xl tracking-tight motion-reduce:animate-none"
      >
        {review ? "Tudo pronto para enviar" : "Ative o Paroquial na sua paróquia"}
      </h1>
      <p className="mb-2 mt-2 animate-motion-field text-muted [animation-delay:60ms] motion-reduce:animate-none">
        {review
          ? "Confira os dados abaixo. Ao continuar, o WhatsApp abrirá com a mensagem preenchida para nossa equipe agilizar sua ativação."
          : "Preencha apenas 3 informações rápidas para iniciar o atendimento no WhatsApp. Sem cobrança automática."}
      </p>
      <div className="mb-5 flex animate-motion-field flex-wrap gap-x-4 text-sm font-semibold text-primary [animation-delay:100ms] motion-reduce:animate-none">
        <Link to="/termos" className="inline-flex min-h-11 items-center underline">
          Termos
        </Link>
        <Link to="/privacidade" className="inline-flex min-h-11 items-center underline">
          Privacidade
        </Link>
      </div>

      {review ? (
        <div key="review-panel" className="animate-signup-step motion-reduce:animate-none">
          <dl className="m-0 animate-motion-card divide-y divide-line rounded-xl border border-line bg-surface px-4 motion-reduce:animate-none">
            {details.map(([label, value]) => (
              <div key={label} className="py-2.5">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="m-0 break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <a
            href={reviewWhatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className={`${bigButtonClass} group relative mt-4 overflow-hidden text-center transition-transform active:scale-[0.985] motion-reduce:transition-none`}
          >
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/30 to-transparent motion-reduce:hidden" />
            <MessageCircle size={20} aria-hidden="true" className="relative z-10 shrink-0" />
            <span className="relative z-10">Abrir WhatsApp</span>
            <span className="sr-only"> (em nova aba)</span>
          </a>
          <button
            type="button"
            onClick={() => {
              flushSync(() => setReview(null));
              document.getElementById("launch-title")?.focus();
            }}
            className={outlineClass + " mt-3 w-full"}
          >
            Editar dados
          </button>
        </div>
      ) : (
        <form key="form-panel" noValidate onSubmit={submit} className="animate-signup-step motion-reduce:animate-none">
          <div className="animate-motion-field [animation-delay:80ms] motion-reduce:animate-none">
            <FormField id="launch-plan" label="Plano de interesse">
              <SignupSelect
                id="launch-plan"
                label="Plano de interesse"
                value={draft.plan}
                options={options}
                onChange={(value) => change("plan", value)}
              />
            </FormField>
            {commercial && <p className="mb-5 -mt-2 text-sm font-semibold text-primary">{selection}</p>}
          </div>

          <div className="animate-motion-field [animation-delay:130ms] motion-reduce:animate-none">
            <FormField id="launch-contact" label="Seu nome" error={errors.contact}>
              <input
                id="launch-contact"
                name="contact"
                className={`${fieldClass} ${focusGlowClass}`}
                type="text"
                autoComplete="name"
                maxLength={120}
                required
                placeholder="Ex.: Pe. Carlos ou Maria (Secretaria)…"
                value={draft.contact}
                aria-invalid={Boolean(errors.contact)}
                aria-describedby={errors.contact ? "launch-contact-error" : undefined}
                onChange={(event) => change("contact", event.target.value)}
              />
            </FormField>
          </div>

          <div className="animate-motion-field [animation-delay:180ms] motion-reduce:animate-none">
            <FormField
              id="launch-parishCity"
              label="Paróquia e cidade"
              error={errors.parishCity}
              hint="Ex.: Paróquia Santo Antônio — Itaitinga, CE"
            >
              <input
                id="launch-parishCity"
                name="parishCity"
                className={`${fieldClass} ${focusGlowClass}`}
                type="text"
                autoComplete="organization"
                maxLength={160}
                required
                placeholder="Ex.: Paróquia Santo Antônio — Itaitinga, CE…"
                value={draft.parishCity}
                aria-invalid={Boolean(errors.parishCity)}
                aria-describedby={
                  [errors.parishCity && "launch-parishCity-error", "launch-parishCity-hint"]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                onChange={(event) => change("parishCity", event.target.value)}
              />
            </FormField>
          </div>

          <div className="animate-motion-field [animation-delay:230ms] motion-reduce:animate-none">
            <button type="submit" className={`${bigButtonClass} relative overflow-hidden transition-transform active:scale-[0.985] motion-reduce:transition-none`}>
              {formReady ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-motion-sheen bg-gradient-to-r from-transparent via-white/30 to-transparent motion-reduce:hidden" /> : null}
              <span className="relative z-10">Continuar para o WhatsApp</span>
            </button>

            <div className="mt-4 rounded-xl border border-line bg-canvas/70 p-4 text-center">
              <p className="m-0 text-sm text-muted">Prefere conversar direto sem preencher?</p>
              <a
                href={directWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className={outlineClass + " mt-2.5 w-full"}
              >
                <MessageCircle size={18} aria-hidden="true" className="shrink-0" />
                Falar direto no WhatsApp
                <ExternalLink size={15} aria-hidden="true" className="shrink-0" />
                <span className="sr-only"> (em nova aba)</span>
              </a>
            </div>
          </div>
        </form>
      )}
    </SubscriptionShell>
  );
}
