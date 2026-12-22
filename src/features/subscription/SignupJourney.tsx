import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, ChevronDown, Church, ExternalLink, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { HomeHeader } from "../home/HomeHeader";
import { commercialPrice, type CommercialCycle, type CommercialPlan } from "../marketing/commercialCatalog";
import { UpgradeCheckoutForm } from "./UpgradeCheckoutForm";
import { getSubscription, paymentDestination } from "./subscription.api";
import { bigButtonClass, outlineClass } from "./SubscriptionShell";
import { trackProductEvent } from "../../shared/lib/productAnalytics";
import "../marketing/landing.css";

export function SignupJourney({ children, login, plan, cycle, name, city, preview, offers, changePlan }: {
  children: ReactNode;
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
  return (
    <div className="landing-theme grid min-h-dvh content-start bg-canvas text-ink lg:grid-cols-[42%_58%] lg:content-stretch">
      <aside className="relative isolate hidden overflow-clip bg-[var(--color-obsidian)] text-white lg:block">
        <div className="sticky top-0 flex min-h-dvh flex-col justify-between gap-10 p-[4vw]">
          <img src="/marketing/comunidade-paroquial.webp" alt="" className="absolute inset-0 -z-20 size-full object-cover object-center" />
          <div className="absolute inset-0 -z-10 bg-linear-to-b from-[#0d1d17]/90 via-[#0d1d17]/45 to-[#0d1d17]/95" />
          <Link to="/" className="inline-flex w-fit items-center gap-2 text-2xl font-extrabold"><Church className="text-accent" />paroquial.</Link>
          <div className="max-w-md">
            <p className="landing-kicker">Paroquial para sua comunidade</p>
            <p className="m-0 break-words font-display text-[clamp(2.5rem,4vw,4rem)] leading-[1.06] text-balance">
              {name || "Sua paróquia, mais perto dos fiéis."}
            </p>
            <p className="mb-0 mt-5 max-w-sm text-lg leading-7 text-white/90">
              {city || "Reúna horários de missa, avisos e contatos em um único endereço oficial."}
            </p>
          </div>
          <p className="m-0 text-sm text-white/85">A comunidade acessa pelo celular, sem instalar aplicativo.</p>
        </div>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-[38rem] px-5 pt-0 pb-12 sm:px-10">
        <header className="flex min-h-14 items-center justify-between gap-2 lg:min-h-20">
          <Link to="/" className="inline-flex items-center gap-2 text-xl font-extrabold lg:hidden"><Church className="text-primary" />paroquial.</Link>
          {login && <Link to={login} className="ml-auto inline-flex min-h-11 items-center text-sm font-bold text-primary">Entrar</Link>}
        </header>
        {plan && price && (
          <div className="mb-6 overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-selection text-primary">
                  {plan.id === "free" ? <Church size={18} aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="font-display text-lg font-medium leading-tight text-ink">{plan.name}</strong>
                    <span className="rounded-full bg-selection px-2 py-0.5 text-[11px] font-bold text-primary">
                      {plan.id === "free" ? "Grátis" : cycle === "annual" ? "Anual" : "Mensal"}
                    </span>
                  </div>
                  <p className="m-0 mt-0.5 text-xs leading-snug text-muted tabular-nums">
                    {plan.id === "free"
                      ? "Permanente · sem cartão de crédito"
                      : `${price.equivalent}/mês${cycle === "annual" ? ` · ${price.annualTotal}/ano` : ""}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-expanded={editing}
                onClick={() => setEditing(!editing)}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-line bg-canvas/60 px-2.5 text-xs font-semibold text-ink transition-colors hover:border-primary/40 hover:bg-selection/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-focus"
              >
                <span>{editing ? "Fechar" : "Alterar"}</span>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className={`transition-transform duration-150 ${editing ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            {editing && (
              <div className="grid min-w-0 gap-3 border-t border-line bg-canvas/40 p-3.5 sm:p-4">
                <div
                  role="group"
                  aria-label="Ciclo de cobrança"
                  className="grid min-w-0 grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1"
                >
                  {(["annual", "monthly"] as const).map(value => {
                    const active = cycle === value;
                    return (
                      <button
                        type="button"
                        key={value}
                        aria-pressed={active}
                        onClick={() => changePlan(plan.id, value)}
                        className={`min-h-9 min-w-0 rounded-lg px-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                          active ? "bg-primary text-white" : "text-muted hover:text-ink"
                        }`}
                      >
                        {value === "annual" ? "Anual · economize" : "Mensal"}
                      </button>
                    );
                  })}
                </div>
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
                        className={`flex min-h-12 w-full min-w-0 items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                          selected
                            ? "border-primary bg-selection/40 ring-1 ring-primary/20"
                            : "border-line bg-surface hover:border-primary/40"
                        }`}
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
            )}
          </div>
        )}
        {children}
        {preview && name && (
          <section aria-label="Prévia da paróquia" className="mt-6">
            <p className="text-sm font-semibold">Veja como vai ficar</p>
            <div inert className="overflow-hidden rounded-2xl border border-line bg-surface">
              <HomeHeader preview tenantName={name} cidade={city} linksHref="#" agendaHref="#" />
              <p className="px-4 text-sm text-muted">Depois, adicione a primeira missa à agenda.</p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function safeInvoice(url?: string | null) {
  try { return url ? paymentDestination(url) : null; }
  catch { return null; }
}

export function SignupPayment({ slug, offers, onContinue, welcome }: {
  slug: string;
  offers: readonly CommercialPlan[];
  onContinue: () => void;
  welcome: ReactNode;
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
  useEffect(() => {
    if (data?.status === "pending") seenPending.current = true;
    if (data?.status === "canceled") seenPending.current = false;
    if (data?.status === "active" && seenPending.current) {
      seenPending.current = false;
      trackProductEvent("plan_converted", { plan: data.planId, cycle: data.cycle });
      void client.invalidateQueries({ queryKey: ["commercial", slug] });
    }
  }, [data, client, slug]);

  if (query.isPending || (!query.isFetchedAfterMount && query.isFetching)) return <p role="status">Consultando assinatura…</p>;
  if (query.isError) return <div role="alert"><p>Não foi possível consultar a assinatura.</p>
    <button type="button" className={outlineClass} onClick={() => void query.refetch()}>Tentar novamente</button></div>;
  if (data?.status === "active") return <><p role="status" className="font-bold text-primary">Assinatura ativa · {data.planId === "pro" ? "Pro" : data.planId === "premium" ? "Essencial" : "Básico"}</p>{welcome}</>;
  if (data?.status === "pending" || data?.status === "past_due" || (!data && invoice !== undefined)) {
    const href = safeInvoice(data?.lastInvoiceUrl ?? invoice);
    return <div className="mt-5 grid gap-4">
      {data && <strong>{data.planId === "pro" ? "Pro" : data.planId === "premium" ? "Essencial" : "Básico"} · {data.price.interval === "year" ? "Anual" : "Mensal"}</strong>}
      <p role="status" className="m-0">{data?.status === "past_due" ? "Pagamento em atraso." : "Aguardando confirmação do pagamento."} {href ? "Abra a fatura e volte aqui para conferir a ativação." : "O link da fatura ainda não está disponível."}</p>
      {href && <a className={bigButtonClass} href={href} target="_blank" rel="noopener noreferrer">Abrir fatura do Asaas <ExternalLink size={16} /></a>}
      <button type="button" disabled={query.isFetching} className={outlineClass} onClick={() => void query.refetch()}>Verificar pagamento</button>
      <Link to={`/${slug}/admin`} className="text-center font-bold text-primary">Continuar no painel</Link>
    </div>;
  }
  return <div className="mt-5 grid gap-4">
    <UpgradeCheckoutForm tenantSlug={slug} offers={offers} onBusy={setBusy} onInvoice={url => {
      seenPending.current = Boolean(url);
      setInvoice(url);
      void query.refetch();
    }} />
    <button type="button" className={outlineClass} disabled={busy} onClick={onContinue}>
      Continuar com o plano Gratuito <ArrowRight size={16} />
    </button>
  </div>;
}
