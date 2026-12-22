import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Church, ExternalLink } from "lucide-react";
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
    <div className="landing-theme grid min-h-dvh bg-canvas text-ink lg:grid-cols-[42%_58%]">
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
      <main className="mx-auto w-full min-w-0 max-w-[38rem] px-5 pb-12 sm:px-10">
        <header className="flex min-h-16 items-center justify-between gap-2 lg:min-h-20">
          <Link to="/" className="inline-flex items-center gap-2 text-xl font-extrabold lg:hidden"><Church className="text-primary" />paroquial.</Link>
          {login && <Link to={login} className="ml-auto inline-flex min-h-11 items-center text-sm font-bold text-primary">Entrar</Link>}
        </header>
        {plan && price && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
            <div>
              <strong>{plan.name}{plan.id !== "free" && (cycle === "annual" ? " · Anual" : " · Mensal")}</strong>
              <p className="m-0 mt-1 text-muted">{plan.id === "free" ? "Gratuito permanente · Sem cartão" : price.equivalent + "/mês" + (cycle === "annual" ? " · " + price.annualTotal + " por ano" : "")}</p>
            </div>
            <button type="button" aria-expanded={editing} className={`min-h-11 py-2 font-semibold underline ${plan.id === "free" ? "text-muted" : "text-primary"}`} onClick={() => setEditing(!editing)}>
              {editing ? "Fechar" : "Alterar plano"}
            </button>
            {editing && <div className="grid w-full gap-2 border-t border-line pt-3">
              <div className="flex gap-3">
                {(["annual", "monthly"] as const).map(value => (
                  <button type="button" key={value} aria-pressed={cycle === value}
                    className="min-h-11 rounded-xl px-3 font-bold aria-pressed:bg-selection aria-pressed:text-primary"
                    onClick={() => changePlan(plan.id, value)}>{value === "annual" ? "Anual" : "Mensal"}</button>
                ))}
              </div>
              {offers.map(item => {
                const quote = commercialPrice(item, cycle);
                return <button key={item.id} type="button" aria-pressed={item.id === plan.id}
                  className="flex min-h-11 items-center justify-between rounded-xl border border-line px-3 aria-pressed:border-primary"
                  onClick={() => { changePlan(item.id, cycle); setEditing(false); }}>
                  <strong>{item.name}</strong>
                  {item.id !== "free" && (cycle === "annual" ? quote.annualTotal + "/ano" : quote.equivalent + "/mês")}
                </button>;
              })}
            </div>}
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
