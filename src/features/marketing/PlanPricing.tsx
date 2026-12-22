import { trackProductEvent } from "../../shared/lib/productAnalytics";
import { useState } from "react";
import { ArrowRight, Check, ExternalLink, Minus } from "lucide-react";
import { Link } from "react-router-dom";
import {
  capacityLabel,
  capacityRows,
  commercialPrice,
  commercialRequestPath,
  type CommercialCycle,
  type CommercialPlan,
} from "./commercialCatalog";
import { LANDING_CONTAINER, LANDING_TITLE } from "./landingStyles";

const outline =
  "inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-center text-sm font-semibold text-ink transition-colors duration-150 hover:border-primary/50 hover:bg-selection/40";

const invertedCta =
  "inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-center text-sm font-bold text-primary shadow-sm transition-colors duration-150 hover:bg-[var(--color-ivory)]";

function templatesLabel(count: number) {
  return count >= 6 ? "Todos os 6 estilos" : `${count} estilos`;
}

export function PlanPricing({ institutionalHref, plans, freeAvailable }: {
  plans: readonly CommercialPlan[];
  freeAvailable: boolean;
  institutionalHref: string | undefined;
}) {
  const [cycle, setCycle] = useState<CommercialCycle>("annual");

  const paid = plans.filter(plan => plan.id !== "free");
  const essential = paid.find(plan => plan.id === "premium");
  const pro = paid.find(plan => plan.id === "pro");

  return (
    <section id="planos" aria-labelledby="titulo-planos" className="scroll-mt-8 border-y border-line bg-[var(--color-stone)] py-10 md:py-16">
      <div className={LANDING_CONTAINER}>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase text-primary">
              Preços especiais de lançamento
            </p>
            <h2 id="titulo-planos" className={LANDING_TITLE}>
              Planos para a sua paróquia
            </h2>
            <p id="condicoes-planos" className="mb-0 mt-3 max-w-[54ch] leading-7 text-pretty text-muted">
              {essential && pro && essential.limits.churches !== null && pro.limits.churches === null
                ? `Comece grátis com a Igreja Matriz. Quando precisar de mais capelas ou campanhas, evolua para o Essencial (até ${essential.limits.churches} igrejas) ou Pro (sem limite).`
                : "Comece grátis com a Igreja Matriz e evolua conforme a comunidade crescer."}
            </p>
          </div>

          <div
            role="group"
            aria-label="Ciclo de cobrança"
            className="inline-flex rounded-xl border border-line bg-surface p-1 shadow-xs"
          >
            <button
              type="button"
              aria-pressed={cycle === "annual"}
              onClick={() => { setCycle("annual"); trackProductEvent("landing_billing_cycle_changed", { cycle: "annual" }); }}
              className={
                "inline-flex min-h-10 touch-manipulation items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors duration-150 " +
                (cycle === "annual"
                  ? "bg-primary text-white"
                  : "text-muted hover:text-ink")
              }
            >
              <span>Anual</span>
              <span
                className={
                  "rounded-full px-2 py-0.5 text-[11px] font-bold " +
                  (cycle === "annual"
                    ? "bg-white/20 text-white"
                    : "bg-selection text-primary")
                }
              >
                Economize
              </span>
            </button>
            <button
              type="button"
              aria-pressed={cycle === "monthly"}
              onClick={() => { setCycle("monthly"); trackProductEvent("landing_billing_cycle_changed", { cycle: "monthly" }); }}
              className={
                "min-h-10 touch-manipulation rounded-lg px-4 text-sm font-semibold transition-colors duration-150 " +
                (cycle === "monthly"
                  ? "bg-primary text-white"
                  : "text-muted hover:text-ink")
              }
            >
              Mensal
            </button>
          </div>
        </div>

        <div id="planos-pagos" className="grid gap-5 lg:grid-cols-3">
          {[...plans.filter(plan => plan.id === "free"), ...paid].map((plan) => {
            const isFree = plan.id === "free";
            const featured = plan.id === "premium";
            const monthly = commercialPrice(plan, "monthly");
            const annual = commercialPrice(plan, "annual");
            const activePrice = cycle === "annual" ? annual : monthly;

            const ctaHref = isFree
              ? freeAvailable
                ? "/assinar/gratuito"
                : commercialRequestPath("free", "monthly")
              : freeAvailable
                ? `/assinar/gratuito?plano=${plan.id}&ciclo=${cycle}`
                : commercialRequestPath(plan.id, cycle);

            const ctaLabel = isFree
              ? freeAvailable
                ? "Criar site gratuito"
                : "Solicitar plano gratuito"
              : `Escolher ${plan.name}`;

            return (
              <article
                key={plan.id}
                data-plan={plan.id}
                aria-labelledby={"plano-" + plan.id}
                aria-describedby="condicoes-planos"
                className={
                  "relative flex min-w-0 flex-col overflow-hidden rounded-2xl p-6 transition-all duration-150 " +
                  (featured
                    ? "border border-primary bg-primary text-[var(--color-ivory)] shadow-xl shadow-primary/25 lg:-translate-y-1"
                    : "border border-line bg-surface text-ink")
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={"m-0 text-xs font-semibold " + (featured ? "text-[var(--color-accent)]" : "text-primary")}>
                      {plan.idealFor}
                    </p>
                    <h3
                      id={"plano-" + plan.id}
                      className={"mb-0 mt-1 font-display text-2xl " + (featured ? "text-white" : "text-ink")}
                    >
                      {plan.name}
                    </h3>
                  </div>
                  {featured ? (
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white">
                      Recomendado
                    </span>
                  ) : null}
                </div>

                <p className={"mb-4 mt-2 text-sm leading-6 text-pretty lg:min-h-18 xl:min-h-12 " + (featured ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
                  {plan.description}
                </p>

                <p className="m-0 flex flex-wrap items-baseline gap-1.5">
                  <strong className={"text-4xl font-extrabold tabular-nums " + (featured ? "text-white" : "text-ink")}>
                    {isFree ? "R$ 0" : activePrice.equivalent}
                  </strong>{" "}
                  <span className={"text-sm " + (featured ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
                    {isFree ? "para sempre" : "por mês"}
                  </span>
                </p>

                {isFree ? (
                  <p className="mb-1 mt-2 text-sm text-muted">
                    Permanente · sem cartão de crédito
                  </p>
                ) : (
                  <p className={"mb-1 mt-2 text-sm tabular-nums " + (featured ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
                    {cycle === "annual" ? (
                      <>
                        {annual.annualTotal}/ano ·{" "}
                        <span className={featured ? "font-semibold text-[var(--color-accent)]" : ""}>
                          Economize {activePrice.annualSaving} por ano
                        </span>
                      </>
                    ) : (
                      `Ou ${annual.annualTotal}/ano (economize ${activePrice.annualSaving})`
                    )}
                  </p>
                )}

                <div className="pt-4">
                  <Link className={(featured ? invertedCta : isFree ? "inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-center text-sm font-bold text-white transition-colors duration-150 hover:bg-primary-hover" : outline) + " w-full"} to={ctaHref}
                    onClick={() => trackProductEvent("plan_selected", { plan: plan.id, cycle: isFree ? null : cycle })}>
                    {ctaLabel} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
                <PlanLimits plan={plan} dark={featured} />
              </article>
            );
          })}
        </div>

        <p className="mb-0 mt-6 text-center text-sm text-muted">
          {freeAvailable
            ? "Ao escolher Essencial ou Pro, crie sua conta e conclua a assinatura no painel. O cadastro não gera cobrança."
            : "Selecione um plano para registrar seu interesse."}
        </p>

        <details id="comparativo" className="group mt-6 rounded-2xl border border-line bg-surface px-5 md:px-6">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-4 font-bold text-ink hover:text-primary [&::-webkit-details-marker]:hidden">
            <span>Comparar todos os recursos e limites</span>
            <span className="text-xs font-semibold text-muted group-open:hidden">Ver tabela completa</span>
            <span className="hidden text-xs font-semibold text-muted group-open:inline">Recolher tabela</span>
          </summary>
          <div className="grid gap-x-8 pb-6 md:grid-cols-2">
            {capacityRows.map(([id, name]) => (
              <div key={id} className="border-t border-line py-4">
                <h3 className="mb-2.5 mt-0 font-display text-xl">{name}</h3>
                <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm tabular-nums">
                  {plans.map((plan) => (
                    <div key={plan.id} className="contents">
                      <dt className="font-bold text-ink">{plan.name}</dt>
                      <dd className="m-0 text-muted">{capacityLabel(plan, id)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            <div className="border-t border-line py-4">
              <h3 className="mb-2.5 mt-0 font-display text-xl">Estilos visuais da página de canais</h3>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm tabular-nums">
                {plans.map((plan) => (
                  <div key={plan.id} className="contents">
                    <dt className="font-bold text-ink">{plan.name}</dt>
                    <dd className="m-0 text-muted">{templatesLabel(plan.templatesCount)}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="border-t border-line py-4">
              <h3 className="mb-2.5 mt-0 font-display text-xl">Endereço público</h3>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {plans.map((plan) => (
                  <div key={plan.id} className="contents">
                    <dt className="font-bold text-ink">{plan.name}</dt>
                    <dd className="m-0 text-muted">
                      {plan.id === "free" ? "Código curto aleatório" : "Personalizado (paroquial.app/suaparoquia)"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="border-t border-line py-4">
              <h3 className="mb-2.5 mt-0 font-display text-xl">Formulários de inscrição</h3>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {plans.map((plan) => (
                  <div key={plan.id} className="contents">
                    <dt className="font-bold text-ink">{plan.name}</dt>
                    <dd className="m-0 text-muted">
                      {plan.id === "free"
                        ? "Não incluso"
                        : plan.id === "premium"
                          ? "Incluso com exportação CSV"
                          : "Sem limites"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="border-t border-line py-4">
              <h3 className="mb-2.5 mt-0 font-display text-xl">Mural de Orações, cores próprias e estatísticas</h3>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {plans.map((plan) => (
                  <div key={plan.id} className="contents">
                    <dt className="font-bold text-ink">{plan.name}</dt>
                    <dd className="m-0 text-muted">{plan.id === "free" ? "Não incluso" : "Incluso"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </details>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-6 py-4">
          <p className="m-0 text-sm text-pretty text-muted">
            <strong className="font-bold text-ink">Diocese, congregação ou santuário?</strong>{" "}
            Montamos uma condição institucional para várias comunidades.
          </p>
          {institutionalHref && (
            <a
              className="inline-flex min-h-11 touch-manipulation items-center gap-1.5 text-sm font-extrabold text-primary hover:underline"
              href={institutionalHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby="landing-external-tab-hint"
            >
              Conversar sobre o Institucional
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function PlanLimits({
  plan,
  dark = false,
}: {
  plan: CommercialPlan;
  dark?: boolean;
}) {
  return (
    <div className={"mt-5 border-t pt-5 " + (dark ? "border-white/15" : "border-line")}>
      <dl className="mb-0 mt-0 grid gap-2 text-sm leading-6 tabular-nums">
        {capacityRows.map(([id, name]) => {
          const unavailable = plan.limits[id] === 0;
          return (
            <div key={id} className="flex items-center justify-between gap-x-3">
              <dt
                className={
                  "inline-flex items-center gap-2 font-medium " +
                  (unavailable
                    ? dark
                      ? "text-[var(--color-ivory-muted)]/60"
                      : "text-muted/70"
                    : dark
                      ? "text-[var(--color-ivory)]"
                      : "text-ink")
                }
              >
                {unavailable ? (
                  <Minus
                    size={15}
                    className={"shrink-0 " + (dark ? "text-[var(--color-ivory-muted)]/50" : "text-muted/50")}
                    aria-hidden="true"
                  />
                ) : (
                  <Check
                    size={15}
                    className={"shrink-0 " + (dark ? "text-[var(--color-accent)]" : "text-primary")}
                    aria-hidden="true"
                  />
                )}
                <span>{name}</span>
              </dt>
              <dd
                className={
                  "m-0 font-semibold " +
                  (unavailable
                    ? dark
                      ? "text-[var(--color-ivory-muted)]/60"
                      : "text-muted/70"
                    : dark
                      ? "text-[var(--color-ivory-muted)]"
                      : "text-muted")
                }
              >
                {capacityLabel(plan, id)}
              </dd>
            </div>
          );
        })}
        <div className="flex items-center justify-between gap-x-3">
          <dt className={"inline-flex items-center gap-2 font-medium " + (dark ? "text-[var(--color-ivory)]" : "text-ink")}>
            <Check
              size={15}
              className={"shrink-0 " + (dark ? "text-[var(--color-accent)]" : "text-primary")}
              aria-hidden="true"
            />
            <span>Estilos visuais</span>
          </dt>
          <dd className={"m-0 font-semibold " + (dark ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
            {templatesLabel(plan.templatesCount)}
          </dd>
        </div>
      </dl>

      <ul
        className={
          "mb-0 mt-3 grid list-none gap-1.5 pl-0 text-sm leading-5 " +
          (dark ? "text-[var(--color-ivory-muted)]" : "text-muted")
        }
      >
        {plan.extras.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check
              size={14}
              className={"mt-0.5 shrink-0 " + (dark ? "text-[var(--color-accent)]" : "text-primary")}
              aria-hidden="true"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
