import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, ChevronDown, Church, Clock3, ExternalLink, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
import { AnimatedCheck } from "../../shared/components/AnimatedCheck";
import { HomeHeader } from "../home/HomeHeader";
import { commercialPrice, type CommercialCycle, type CommercialPlan } from "../marketing/commercialCatalog";
import { BoletoPayment, PixPayment } from "./PaymentDocuments";
import { UpgradeCheckoutForm } from "./UpgradeCheckoutForm";
import { getSubscription, paymentDestination } from "./subscription.api";
import { bigButtonClass, Failure, outlineClass } from "./SubscriptionShell";
import { PublicDialog } from "../../shared/components/PublicDialog";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import "../marketing/landing.css";

export function BillingCycleToggle({
  cycle,
  onChange,
  annualLabel = "Anual",
  monthlyLabel = "Mensal",
}: {
  cycle: CommercialCycle;
  onChange: (cycle: CommercialCycle) => void;
  annualLabel?: string;
  monthlyLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Ciclo de cobrança"
      className="relative grid min-w-0 grid-cols-2 gap-1 rounded-xl border border-line bg-canvas p-1"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1 top-1 left-1 w-[calc(50%-0.375rem)] rounded-lg bg-primary shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          cycle === "monthly" ? "translate-x-[calc(100%+0.25rem)]" : "translate-x-0"
        }`}
      />
      {(["annual", "monthly"] as const).map((value) => {
        const active = cycle === value;
        return (
          <button
            type="button"
            key={value}
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={`relative z-10 min-h-11 min-w-0 rounded-lg px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${
              active ? "text-white" : "text-muted hover:text-ink"
            }`}
          >
            {value === "annual" ? annualLabel : monthlyLabel}
          </button>
        );
      })}
    </div>
  );
}

export function SignupJourney({ children, topBar, login, plan, cycle, name, city, preview, offers, changePlan, inlinePlan = false }: {
  children: ReactNode | ((planSummary: ReactNode) => ReactNode);
  inlinePlan?: boolean;
  topBar?: ReactNode;
  login?: string;
  plan?: CommercialPlan;
  cycle: CommercialCycle;
  name: string;
  city: string;
  preview: boolean;
  offers: readonly CommercialPlan[];
  changePlan: (plan: CommercialPlan["id"], cycle: CommercialCycle) => void;
}) {
  const [editing, setEditing] = useState(false);
  const price = plan && commercialPrice(plan, cycle);
  const planSummary = plan && price && (
    <>
      <div className={inlinePlan ? "mb-4 rounded-xl bg-selection/70 px-3.5" : "mb-4 border-b border-line"}>
        <div className="flex items-center justify-between gap-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Church size={20} aria-hidden="true" className="shrink-0 text-primary" />
            <div key={`${plan.id}:${cycle}`} className="flex animate-fade-in flex-wrap items-baseline gap-x-2 text-sm leading-5 motion-reduce:animate-none">
              <strong className="font-bold text-primary">{plan.id === "free" ? plan.name : `${plan.name} ${cycle === "annual" ? "anual" : "mensal"}`}</strong>
              <span className="text-xs font-medium tabular-nums text-muted">
                {plan.id === "free" ? "Sem cartão de crédito" : cycle === "annual" ? `${price.annualTotal}/ano · equivale a ${price.equivalent}/mês` : `${price.equivalent}/mês · cobrança mensal`}
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-expanded={editing}
            onClick={() => setEditing(true)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-selection/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
          >
            Alterar
            <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-200 motion-reduce:transition-none ${editing ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>
      {editing && (
        <PublicDialog
          open
          onClose={() => setEditing(false)}
          title="Escolher plano"
          description="Você pode começar no Gratuito e mudar quando quiser, sem cobrança durante o cadastro."
        >
          <div className="grid gap-3 px-4 pb-5 pt-2 sm:px-5">
            <BillingCycleToggle cycle={cycle} annualLabel="Anual · economize" onChange={(value) => changePlan(plan.id, value)} />
            <div className="grid min-w-0 gap-2">
              {offers.map(item => {
                const quote = commercialPrice(item, cycle);
                const selected = item.id === plan.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => { changePlan(item.id, cycle); setEditing(false); }}
                    className={`flex min-h-14 w-full min-w-0 items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${selected ? "border-primary bg-selection/40 ring-1 ring-primary/20" : "border-line bg-surface hover:border-primary/40"}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <strong className="text-sm font-bold text-ink">{item.name}</strong>
                        {selected ? <Check size={14} strokeWidth={2.5} className="shrink-0 text-primary" aria-hidden="true" /> : null}
                      </div>
                      <span className="block text-xs leading-snug text-muted">{item.idealFor}</span>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-right text-xs font-bold text-ink tabular-nums">
                      {item.id === "free" ? "R$ 0" : cycle === "annual" ? `${quote.annualTotal}/ano` : `${quote.equivalent}/mês`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </PublicDialog>
      )}
    </>
  );
  return (
    <div className="landing-theme grid min-h-dvh bg-surface text-ink lg:grid-cols-[44%_minmax(0,1fr)]">
      <aside className="relative hidden bg-[var(--color-obsidian)] text-white lg:block">
        <div className="sticky top-0 isolate flex min-h-dvh flex-col justify-between gap-12 overflow-hidden p-[4vw]">
          <img src="/marketing/comunidade-paroquial.webp" alt="" className="absolute inset-0 -z-20 size-full object-cover object-[60%_center]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(13,29,23,0.72),transparent_29%,rgba(13,29,23,0.06)_47%,rgba(8,26,20,0.96)_100%)]" />
          <Link to="/" className="inline-flex w-fit items-center gap-2 text-2xl font-extrabold tracking-tight text-white">
            <Church className="text-[#ffdb86]" size={29} aria-hidden="true" />paroquial.
          </Link>
          <div className="max-w-lg">
            <p className="m-0 animate-motion-title wrap-anywhere font-display text-[clamp(2.5rem,3.9vw,4.25rem)] leading-[1.06] text-balance motion-reduce:animate-none">
              {name || <>Sua paróquia,<br /><em className="text-[#ffdb86]">mais perto</em> dos fiéis.</>}
            </p>
            <p className="mb-0 mt-5 max-w-sm animate-motion-field text-base leading-7 wrap-anywhere text-white/95 [animation-delay:80ms] motion-reduce:animate-none">
              {city || "Compartilhe horários de missa, avisos e contatos em um só lugar."}
            </p>
            {name && (
              <div inert aria-label="Prévia ao vivo da capa" className="mt-5 animate-motion-card overflow-hidden rounded-2xl border border-white/15 bg-surface text-ink shadow-xl motion-reduce:animate-none">
                <HomeHeader preview tenantName={name} cidade={city} linksHref="#" agendaHref="#" />
              </div>
            )}
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="mx-auto flex w-full max-w-[33rem] items-center justify-between gap-2 px-5 py-1 sm:px-8 lg:max-w-none lg:justify-end lg:px-10 lg:pt-4">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-xl font-extrabold tracking-tight text-ink lg:hidden">
            <Church className="text-primary" size={22} aria-hidden="true" />paroquial.
          </Link>
          {login && <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-muted sm:inline">Já tem conta?</span>
            <Link to={login} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus">
              Entrar <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>}
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[33rem] px-5 pt-2 pb-6 sm:px-8 lg:my-auto lg:pb-12">
          {topBar}
          {!inlinePlan ? planSummary : null}
          {typeof children === "function" ? children(inlinePlan ? planSummary : null) : children}
          {preview && name && (
            <details aria-label="Prévia da paróquia" className="group mt-4 animate-motion-pill rounded-2xl border border-line bg-surface motion-reduce:animate-none">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-sm font-semibold text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                <span>Ver prévia da página</span>
                <ChevronDown size={15} aria-hidden="true" className="transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <div inert className="animate-signup-panel overflow-hidden border-t border-line motion-reduce:animate-none">
                <HomeHeader preview tenantName={name} cidade={city} linksHref="#" agendaHref="#" />
              </div>
            </details>
          )}
        </main>
      </div>
    </div>
  );
}

function safeInvoice(url?: string | null) {
  try { return url ? paymentDestination(url) : null; }
  catch { return null; }
}

export function SignupPayment({ slug, offers, onContinue, welcome, headingRef, compact = false, onDismiss, initialSelection, onStateChange }: {
  initialSelection?: { plan: "premium" | "pro"; cycle: "monthly" | "annual" };
  slug: string;
  offers: readonly CommercialPlan[];
  onContinue: () => void;
  welcome: ReactNode;
  headingRef?: Ref<HTMLHeadingElement>;
  /** Dentro de um diálogo: sem título duplicado e com layout enxuto. */
  compact?: boolean;
  onDismiss?: () => void;
  onStateChange?: (state: "loading" | "error" | "checkout" | "pending" | "active") => void;
}) {
  const client = useQueryClient();
  const [invoice, setInvoice] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  const seenPending = useRef(false);
  const query = useQuery({
    queryKey: ["subscription", slug],
    queryFn: () => getSubscription(slug),
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: q => q.state.data?.status === "pending",
    refetchInterval: q => q.state.data?.status === "pending" ? 15000 : false,
  });
  const data = query.data;
  const awaitingPayment = data?.status === "pending" || data?.status === "past_due" || (!data && invoice !== undefined);
  const currentState: "loading" | "error" | "checkout" | "pending" | "active" =
    query.isPending || (!query.isFetchedAfterMount && query.isFetching)
      ? "loading"
      : query.isError
        ? "error"
        : data?.status === "active"
          ? "active"
          : awaitingPayment
            ? "pending"
            : "checkout";
  useEffect(() => { onStateChange?.(currentState); }, [currentState, onStateChange]);
  const title = data?.status === "active" ? "Seu site foi criado!" : awaitingPayment ? "Acompanhe seu pagamento" : "Finalize sua assinatura";
  const heading = !compact ? (
    <h1 ref={headingRef} tabIndex={-1} className="m-0 animate-motion-title break-words font-display text-[1.75rem] leading-tight text-ink outline-none sm:text-[1.875rem] motion-reduce:animate-none">{title}</h1>
  ) : null;
  useEffect(() => {
    if (data?.status === "pending") seenPending.current = true;
    if (data?.status === "canceled") seenPending.current = false;
    if (data?.status === "active" && seenPending.current) {
      seenPending.current = false;
      trackProductEvent("plan_converted", { plan: data.planId, cycle: data.cycle });
      void client.invalidateQueries({ queryKey: ["commercial", slug] });
    }
  }, [data, client, slug]);

  if (query.isPending || (!query.isFetchedAfterMount && query.isFetching)) return <div key="loading" className="animate-signup-step motion-reduce:animate-none">{heading}<p role="status" className={compact ? "m-0 py-4 text-center text-sm text-muted" : undefined}>Consultando assinatura…</p></div>;
  if (query.isError) return <div key="error" className="animate-signup-step motion-reduce:animate-none">{heading}<Failure message="Não foi possível consultar a assinatura." />
    <button type="button" className={outlineClass} onClick={() => void query.refetch()}>Tentar novamente</button></div>;
  if (data?.status === "active") return <div key="active" className="animate-signup-step motion-reduce:animate-none">{heading}<p role="status" className={`mb-0 flex animate-motion-pill items-center gap-2 rounded-xl bg-selection px-4 py-3 text-sm font-semibold text-primary motion-reduce:animate-none ${compact ? "mt-0" : "mt-4"}`}><AnimatedCheck size={18} /> Assinatura ativa · {data.planId === "pro" ? "Pro" : data.planId === "premium" ? "Essencial" : "Básico"}</p>{welcome}</div>;
  if (awaitingPayment) {
    const href = safeInvoice(data?.lastInvoiceUrl ?? invoice);
    return <div key="pending" className="animate-signup-step motion-reduce:animate-none">{heading}<div className={`grid gap-3 ${compact ? "mt-0" : "mt-5 gap-4"}`}>
      <div className="grid animate-motion-field gap-2.5 rounded-xl bg-selection/45 p-4 motion-reduce:animate-none">
        <span className="grid size-10 animate-motion-halo place-items-center rounded-xl bg-selection text-primary motion-reduce:animate-none"><Clock3 size={22} aria-hidden="true" /></span>
        <p role="status" className="m-0 text-base font-semibold text-ink">{data?.status === "past_due" ? "Pagamento em atraso" : "Aguardando confirmação do pagamento"}</p>
        {data && <p className="m-0 text-sm font-semibold text-muted">{data.planId === "pro" ? "Pro" : data.planId === "premium" ? "Essencial" : "Básico"} · {data.price.interval === "year" ? "Anual" : "Mensal"}</p>}
        <p className="m-0 text-sm leading-6 text-muted">Assim que o pagamento for confirmado, você poderá usar os recursos da assinatura.</p>
      </div>
      <PixPayment tenantSlug={slug} />
      <BoletoPayment tenantSlug={slug} fallback={href && <a className={bigButtonClass} href={href} target="_blank" rel="noopener noreferrer">Abrir fatura do Asaas <ExternalLink size={16} aria-hidden="true" /></a>} />
      <button type="button" disabled={query.isFetching} className={outlineClass} onClick={() => void query.refetch()}>Verificar pagamento</button>
      {onDismiss
        ? <button type="button" onClick={onDismiss} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">Fechar e continuar no painel <ArrowRight size={16} aria-hidden="true" /></button>
        : <Link to={`/${slug}/admin`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-primary hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">Continuar no painel <ArrowRight size={16} aria-hidden="true" /></Link>}
    </div></div>;
  }
  return <div key="checkout" className="animate-signup-step motion-reduce:animate-none">{heading}<div className={`grid ${compact ? "gap-2.5" : "mt-5 gap-4"}`}>
    {!compact ? <p className="m-0 text-sm leading-6 text-muted">Revise o plano e informe os dados para gerar sua fatura.</p> : null}
    <UpgradeCheckoutForm tenantSlug={slug} offers={offers} compact={compact} onBusy={setBusy} initialSelection={initialSelection} onInvoice={url => {
      seenPending.current = Boolean(url);
      setInvoice(url);
      void query.refetch();
    }} />
    <div className={compact ? "text-center" : "grid gap-2 border-t border-line pt-4"}>
      {!compact ? <p className="m-0 flex items-start gap-2 text-sm leading-5 text-muted"><LockKeyhole size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /> Seu site já foi criado e está privado.</p> : null}
      <button type="button" className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50 ${compact ? "text-muted hover:bg-canvas hover:text-ink" : "text-primary hover:bg-selection"}`} disabled={busy} onClick={onContinue}>
        {compact ? "Seguir no Gratuito por enquanto" : <>Continuar com o plano Gratuito <ArrowRight size={16} aria-hidden="true" /></>}
      </button>
    </div>
  </div></div>;
}
