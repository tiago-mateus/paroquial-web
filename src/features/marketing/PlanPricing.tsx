import { useState } from "react";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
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
  "inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-xl border border-control-border bg-surface px-4 py-2 text-center text-sm font-bold text-ink transition-colors duration-150 hover:border-ink hover:bg-[var(--color-stone)]";

const featuredCta =
  "inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-2 text-center text-sm font-extrabold text-[var(--color-accent-ink)] transition-colors duration-150 hover:bg-[#f2c761]";

function templatesLabel(count: number) {
  return count >= 6 ? "Todos os 6 estilos" : `${count} estilos`;
}

export function PlanPricing({ institutionalHref, plans, freeAvailable }: {
  plans: readonly CommercialPlan[];
  freeAvailable: boolean;
  institutionalHref: string | undefined;
}) {
  const [cycle, setCycle] = useState<CommercialCycle>("annual");

  return (
    <section id="planos" aria-labelledby="titulo-planos" className="scroll-mt-8 border-y border-line bg-[var(--color-stone)] py-16 md:py-24">
      <div className={LANDING_CONTAINER}>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase text-primary">
              Planos e recursos
            </p>
            <h2 id="titulo-planos" className={LANDING_TITLE}>
              Planos para a sua paróquia
            </h2>
            <p id="condicoes-planos" className="mb-0 mt-3 max-w-[54ch] leading-7 text-pretty text-muted">
              Comece grátis com a Igreja Matriz ou evolua para o Essencial e o Pro conforme a rotina da sua equipe.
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
              onClick={() => setCycle("annual")}
              className={
                "inline-flex min-h-10 touch-manipulation items-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors duration-150 " +
                (cycle === "annual"
                  ? "bg-[var(--color-obsidian)] text-[var(--color-ivory)]"
                  : "text-muted hover:text-ink")
              }
            >
              <span>Anual</span>
              <span
                className={
                  "rounded-full px-2 py-0.5 text-[11px] font-extrabold " +
                  (cycle === "annual"
                    ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
                    : "bg-selection text-primary")
                }
              >
                -18%
              </span>
            </button>
            <button
              type="button"
              aria-pressed={cycle === "monthly"}
              onClick={() => setCycle("monthly")}
              className={
                "min-h-10 touch-manipulation rounded-lg px-4 text-sm font-bold transition-colors duration-150 " +
                (cycle === "monthly"
                  ? "bg-[var(--color-obsidian)] text-[var(--color-ivory)]"
                  : "text-muted hover:text-ink")
              }
            >
              Mensal
            </button>
          </div>
        </div>

        <div id="planos-pagos" className="grid gap-5 lg:grid-cols-3">
          {plans.map((plan) => {
            const isFree = plan.id === "free";
            const featured = plan.id === "premium";
            const monthly = commercialPrice(plan, "monthly");
            const annual = commercialPrice(plan, "annual");
            const activePrice = cycle === "annual" ? annual : monthly;
            const discount = isFree
              ? null
              : (1 - plan.annual / (plan.monthly * 12)).toLocaleString("pt-BR", {
                  style: "percent",
                  maximumFractionDigits: 2,
                });

            const ctaHref = isFree
              ? freeAvailable
                ? "/assinar/gratuito"
                : commercialRequestPath("free", "monthly")
              : freeAvailable
                ? `/assinar/gratuito?plano=${plan.id}&ciclo=${cycle}`
                : commercialRequestPath(plan.id, cycle);

            const ctaLabel = isFree
              ? freeAvailable
                ? "Começar gratuitamente"
                : "Solicitar plano gratuito"
              : `Escolher ${plan.name}`;

            return (
              <article
                key={plan.id}
                data-plan={plan.id}
                aria-labelledby={"plano-" + plan.id}
                aria-describedby="condicoes-planos"
                className={
                  "flex min-w-0 flex-col rounded-2xl p-6 transition-shadow duration-150 " +
                  (featured
                    ? "border border-[var(--color-obsidian)] bg-[var(--color-obsidian)] text-[var(--color-ivory)] shadow-xl"
                    : "border border-line bg-surface text-ink")
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className={
                        "m-0 text-xs font-bold " +
                        (featured ? "text-[var(--color-accent)]" : "text-primary")
                      }
                    >
                      {plan.idealFor}
                    </p>
                    <h3
                      id={"plano-" + plan.id}
                      className={
                        "mb-0 mt-1 font-display text-2xl " +
                        (featured ? "text-[var(--color-ivory)]" : "text-ink")
                      }
                    >
                      {plan.name}
                    </h3>
                  </div>
                  {featured ? (
                    <span className="shrink-0 rounded-full bg-[var(--color-accent)] px-3 py-1 text-xs font-extrabold text-[var(--color-accent-ink)]">
                      Mais escolhido
                    </span>
                  ) : null}
                </div>

                <p
                  className={
                    "mb-5 mt-2 text-sm leading-6 text-pretty lg:min-h-12 " +
                    (featured ? "text-[var(--color-ivory-muted)]" : "text-muted")
                  }
                >
                  {plan.description}
                </p>

                <p className="m-0 flex items-baseline gap-1.5">
                  <strong
                    className={
                      "text-4xl font-extrabold tabular-nums " +
                      (featured ? "text-[var(--color-ivory)]" : "text-ink")
                    }
                  >
                    {isFree ? "R$ 0" : activePrice.equivalent}
                  </strong>{" "}
                  <span className={"text-sm " + (featured ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
                    {isFree ? "para sempre" : "por mês"}
                  </span>
                </p>

                {isFree ? (
                  <div className="mb-1 mt-4 rounded-xl border border-line bg-[var(--color-stone)]/60 p-3.5 text-sm">
                    <p className="m-0 font-bold text-ink">Sem cartão de crédito</p>
                    <p className="mb-0 mt-1 text-xs leading-5 text-muted">
                      Plano permanente para publicar a Matriz e testar a rotina do Paroquial.
                    </p>
                  </div>
                ) : (
                  <div
                    className={
                      "mb-1 mt-4 rounded-xl border p-3.5 text-sm " +
                      (featured
                        ? "border-white/15 bg-white/5"
                        : "border-line bg-[var(--color-stone)]/60")
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={"font-semibold " + (featured ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
                        {cycle === "annual" ? "Pagamento anual único" : "No plano anual"}
                      </span>
                      <span
                        className={
                          "rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums " +
                          (featured
                            ? "bg-[var(--color-accent)]/20 text-[var(--color-accent)]"
                            : "bg-selection text-primary")
                        }
                      >
                        -{discount}
                      </span>
                    </div>
                    <p
                      className={
                        "mb-0 mt-1.5 font-bold tabular-nums " +
                        (featured ? "text-[var(--color-ivory)]" : "text-ink")
                      }
                    >
                      {annual.annualTotal} cobrados por ano
                    </p>
                    <p
                      className={
                        "mb-0 mt-1 text-xs leading-5 tabular-nums " +
                        (featured ? "text-[var(--color-ivory-muted)]" : "text-muted")
                      }
                    >
                      Economize {annual.annualSaving} ({discount}) em relação a 12 mensalidades.
                    </p>
                  </div>
                )}

                <PlanLimits plan={plan} dark={featured} />

                <div className="mt-auto pt-6">
                  <Link className={(featured ? featuredCta : outline) + " w-full"} to={ctaHref}>
                    {ctaLabel} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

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
    <div className="mt-4">
      <dl className="mb-0 mt-0 grid gap-2 text-sm leading-6 tabular-nums">
        {capacityRows.map(([id, name]) => (
          <div key={id} className="flex items-center justify-between gap-x-3">
            <dt className={"inline-flex items-center gap-2 font-semibold " + (dark ? "text-[var(--color-ivory)]" : "text-ink")}>
              <Check
                size={15}
                className={"shrink-0 " + (dark ? "text-[var(--color-accent)]" : "text-primary")}
                aria-hidden="true"
              />
              <span>{name}</span>
            </dt>
            <dd className={"m-0 font-medium " + (dark ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
              {capacityLabel(plan, id)}
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-x-3">
          <dt className={"inline-flex items-center gap-2 font-semibold " + (dark ? "text-[var(--color-ivory)]" : "text-ink")}>
            <Check
              size={15}
              className={"shrink-0 " + (dark ? "text-[var(--color-accent)]" : "text-primary")}
              aria-hidden="true"
            />
            <span>Estilos da página</span>
          </dt>
          <dd className={"m-0 font-medium " + (dark ? "text-[var(--color-ivory-muted)]" : "text-muted")}>
            {templatesLabel(plan.templatesCount)}
          </dd>
        </div>
      </dl>

      <ul
        className={
          "mb-0 mt-3 grid list-none gap-2 border-t pt-3 pl-0 text-sm leading-5 " +
          (dark ? "border-white/15 text-[var(--color-ivory)]" : "border-line text-ink")
        }
      >
        {plan.extras.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check
              size={15}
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
