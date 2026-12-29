import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, ChevronDown, Church, Clock3, ExternalLink, LockKeyhole } from "lucide-react";
import { Link } from "react-router-dom";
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
      className="grid min-w-0 grid-cols-2 gap-1 rounded-xl border border-line bg-canvas p-1"
    >
      {(["annual", "monthly"] as const).map((value) => {
        const active = cycle === value;
        return (
          <button
            type="button"
            key={value}
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={`min-h-11 min-w-0 rounded-lg px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none ${
              active ? "bg-primary text-white" : "text-muted hover:text-ink"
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
      <div className={inlinePlan ? "mb-3 rounded-xl border border-line bg-canvas/55 px-3.5" : "border-b border-line bg-canvas/55"}>
        <div className={`flex items-center justify-between gap-3 py-2.5 ${inlinePlan ? "" : "px-4 sm:px-6"}`}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${plan.id === "free" ? "bg-primary" : "bg-accent ring-2 ring-accent/35"}`} />
            <div className="min-w-0">
              <p className="m-0 text-sm font-bold leading-snug text-ink">{plan.name}</p>
              <p className="m-0 text-xs leading-snug tabular-nums text-muted">
                {plan.id === "free" ? "Grátis · sem cartão de crédito" : `${price.equivalent}/mês · ${cycle === "annual" ? `${price.annualTotal}/ano` : "cobrança mensal"}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-expanded={editing}
            onClick={() => setEditing(true)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-selection/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
          >
            Alterar
            <ChevronDown size={14} aria-hidden="true" />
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
                    className={`flex min-h-14 w-full min-w-0 items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus ${selected ? "border-primary bg-selection/40 ring-1 ring-primary/20" : "border-line bg-surface hover:border-primary/40"}`}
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
    <div className="landing-theme grid min-h-dvh content-start bg-surface text-ink lg:grid-cols-[42%_58%] lg:content-stretch lg:bg-canvas">
      <aside className="relative isolate hidden overflow-clip bg-[var(--color-obsidian)] text-white lg:block">
        <div className="sticky top-0 flex min-h-dvh flex-col justify-between gap-8 p-[4vw]">
          <div className="absolute inset-0 -z-10 bg-linear-to-b from-[#0d1d17]/90 via-[#0d1d17]/45 to-[#0d1d17]/95" />
          <Link to="/" className="inline-flex w-fit items-center gap-2 text-2xl font-extrabold"><Church className="text-accent" />paroquial.</Link>
          <div className="grid max-w-md gap-5">
            <div>
              <p className="landing-kicker">Paroquial para sua comunidade</p>
              <p className="m-0 break-words font-display text-[clamp(2.2rem,3.6vw,3.5rem)] leading-[1.06] text-balance">
                {name || "Sua paróquia, mais perto dos fiéis."}
              </p>
              <p className="mb-0 mt-4 max-w-sm text-base leading-7 text-white/90">
                {city || "Reúna horários de missa, avisos e contatos em um único endereço oficial."}
              </p>
            </div>
            {name && (
              <div inert aria-label="Prévia ao vivo da capa" className="overflow-hidden rounded-2xl border border-white/15 bg-surface text-ink shadow-xl">
                <HomeHeader preview tenantName={name} cidade={city} linksHref="#" agendaHref="#" />
              </div>
            )}
          </div>
          <p className="m-0 text-sm text-white/85">A comunidade acessa pelo celular, sem instalar aplicativo.</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col bg-surface lg:bg-canvas">
        <header className="border-b border-line/80 bg-surface/95 backdrop-blur-xs lg:border-b-0 lg:bg-transparent lg:backdrop-blur-none">
          <div className="mx-auto grid w-full max-w-[34rem] grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-2 pb-1 sm:px-6 lg:flex lg:min-h-14 lg:max-w-[36rem] lg:justify-end lg:py-0">
            <span aria-hidden="true" className="lg:hidden" />
            <div className="flex flex-col items-center text-center lg:hidden">
              <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-xl font-extrabold tracking-tight text-ink transition-opacity hover:opacity-80"><Church className="text-primary" size={22} aria-hidden="true" />paroquial.</Link>
            </div>
            <div className="flex justify-end">
              {login && <Link to={login} className="inline-flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold text-primary transition-colors hover:bg-selection/60 focus-visible:outline-2 focus-visible:outline-focus">Entrar</Link>}
            </div>
          </div>
          {topBar ? (
            <div className="mx-auto w-full max-w-[34rem] px-6 pb-3 pt-2.5 lg:max-w-[36rem] lg:px-14 lg:pt-0">
              {topBar}
            </div>
          ) : null}
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[34rem] px-6 pb-10 pt-5 lg:max-w-[36rem] lg:pt-6">
          <div className="lg:rounded-2xl lg:border lg:border-line lg:bg-surface lg:shadow-xs">
            {!inlinePlan ? planSummary : null}
            <div className="lg:p-8">
              {typeof children === "function" ? children(inlinePlan ? planSummary : null) : children}
            </div>
          </div>
          {preview && name && (
            <details aria-label="Prévia da paróquia" className="group mt-4 rounded-2xl border border-line bg-surface">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-sm font-semibold text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                <span>Ver prévia da página</span>
                <ChevronDown size={15} aria-hidden="true" className="transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <div inert className="animate-signup-panel overflow-hidden border-t border-line">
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
    <h1 ref={headingRef} tabIndex={-1} className="m-0 break-words font-display text-[1.75rem] leading-tight text-ink outline-none sm:text-[1.875rem]">{title}</h1>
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

  if (query.isPending || (!query.isFetchedAfterMount && query.isFetching)) return <>{heading}<p role="status" className={compact ? "m-0 py-4 text-center text-sm text-muted" : undefined}>Consultando assinatura…</p></>;
  if (query.isError) return <>{heading}<Failure message="Não foi possível consultar a assinatura." />
    <button type="button" className={outlineClass} onClick={() => void query.refetch()}>Tentar novamente</button></>;
  if (data?.status === "active") return <>{heading}<p role="status" className={`mb-0 flex items-center gap-2 rounded-xl bg-selection px-4 py-3 text-sm font-semibold text-primary ${compact ? "mt-0" : "mt-4"}`}><Check size={18} aria-hidden="true" /> Assinatura ativa · {data.planId === "pro" ? "Pro" : data.planId === "premium" ? "Essencial" : "Básico"}</p>{welcome}</>;
  if (awaitingPayment) {
    const href = safeInvoice(data?.lastInvoiceUrl ?? invoice);
    return <>{heading}<div className={`grid gap-3 ${compact ? "mt-0" : "mt-5 gap-4"}`}>
      <div className="grid gap-2.5 rounded-xl bg-selection/45 p-4">
        <span className="grid size-10 place-items-center rounded-xl bg-selection text-primary"><Clock3 size={22} aria-hidden="true" /></span>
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
    </div></>;
  }
  return <>{heading}<div className={`grid ${compact ? "gap-2.5" : "mt-5 gap-4"}`}>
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
  </div></>;
}
