import { useEffect, useRef, useState } from "react";
import { CalendarDays, CheckCircle2, Link2, MapPin, MessageCircle, RefreshCw } from "lucide-react";
import { LANDING_CONTAINER, LANDING_TITLE } from "./landingStyles";
import { useLandingScrollReveal } from "./useLandingScrollReveal";

type RoutineScenario = {
  id: string;
  number: string;
  problem: string;
  solutionTag: string;
  solutionTitle: string;
  solutionText: string;
  badge: string;
  preview: "schedule" | "notice" | "single-link" | "chapels";
};

const SCENARIOS: readonly RoutineScenario[] = [
  {
    id: "horarios",
    number: "01",
    problem: "A secretaria responde às mesmas perguntas sobre horários todos os dias.",
    solutionTag: "Agenda centralizada",
    solutionTitle: "Horários sempre à mão",
    solutionText: "O fiel consulta missas e confissões pelo celular, sem precisar mandar mensagem.",
    badge: "Atualizado hoje",
    preview: "schedule",
  },
  {
    id: "whatsapp",
    number: "02",
    problem: "Avisos importantes se perdem nos grupos de WhatsApp.",
    solutionTag: "Mural e canais oficiais",
    solutionTitle: "Um lugar fixo para os avisos",
    solutionText: "Destaques e canais oficiais ficam organizados no mesmo endereço, fáceis de reenviar.",
    badge: "Link fixo",
    preview: "notice",
  },
  {
    id: "redes",
    number: "03",
    problem: "Os horários publicados nas redes sociais ficam desatualizados.",
    solutionTag: "Edição em um só lugar",
    solutionTitle: "Mudou no painel, já vale",
    solutionText: "Atualize uma única vez e o mesmo link da bio mostra o horário correto na hora.",
    badge: "Sincronizado",
    preview: "single-link",
  },
  {
    id: "capelas",
    number: "04",
    problem: "Os fiéis têm dificuldade para encontrar algumas capelas.",
    solutionTag: "Matriz e comunidades",
    solutionTitle: "Cada capela com seu endereço",
    solutionText: "Separe horários e localização de cada comunidade para ninguém ficar perdido.",
    badge: "Comunidades",
    preview: "chapels",
  },
];

export function ParishRoutineSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useLandingScrollReveal(sectionRef);

  useEffect(() => {
    let rafId = 0;

    const updateActiveFromScroll = () => {
      rafId = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 1;
      if (rect.bottom < 0 || rect.top > viewportHeight) return;

      const focusY = viewportHeight * 0.5;
      let closestIndex = 0;
      let closestDistance = Number.POSITIVE_INFINITY;

      itemRefs.current.forEach((node, index) => {
        if (!node) return;
        const itemRect = node.getBoundingClientRect();
        const centerY = itemRect.top + itemRect.height / 2;
        const distance = Math.abs(centerY - focusY);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });

      setActiveIndex(closestIndex);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActiveFromScroll);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateActiveFromScroll();

    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const active = SCENARIOS[activeIndex];

  return (
    <section
      ref={sectionRef}
      aria-labelledby="rotina-paroquial"
      className="landing-section bg-surface"
    >
      <div className={LANDING_CONTAINER}>
        <div className="max-w-2xl">
          <h2 id="rotina-paroquial" className={LANDING_TITLE}>
            Sua paróquia também vive essas situações?
          </h2>
          <p className="mb-0 mt-3 text-pretty leading-7 text-muted">
            Com o Paroquial, a equipe atualiza as informações em um só lugar e compartilha sempre o mesmo endereço com a comunidade.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-10">
          <div className="landing-routine-timeline grid gap-3 pl-5 lg:col-span-6 lg:gap-5 lg:pl-6" role="list">
            {SCENARIOS.map((scenario, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={scenario.id}
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  type="button"
                  data-index={index}
                  data-completed={index < activeIndex ? "true" : undefined}
                  aria-pressed={isActive}
                  onClick={() => setActiveIndex(index)}
                  className={
                    "landing-reveal landing-routine-card group relative w-full rounded-2xl border p-4 text-left transition-[background-color,border-color,box-shadow] duration-300 md:p-6 " +
                    (isActive
                      ? "border-primary bg-selection/70 shadow-md"
                      : "border-line bg-surface hover:border-primary/40 hover:bg-selection/25")
                  }
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={
                        "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums transition-colors " +
                        (isActive
                          ? "bg-primary text-white"
                          : "bg-selection text-primary group-hover:bg-primary/15")
                      }
                    >
                      {scenario.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="landing-routine-problem m-0 font-semibold leading-6 text-ink">
                        {scenario.problem}
                      </p>
                      <p className="landing-routine-solution mb-0 mt-3 flex items-start gap-2 border-t border-line pt-3 text-xs leading-relaxed font-semibold text-primary lg:hidden">
                        <CheckCircle2 size={15} className="landing-routine-check mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{scenario.solutionTitle}: {scenario.solutionText}</span>
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:sticky lg:top-24 lg:col-span-6 lg:block">
            <div className="rounded-3xl border border-line bg-[var(--color-stone)] p-7 shadow-sm">
              <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-line/70" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${((activeIndex + 1) / SCENARIOS.length) * 100}%` }}
                />
              </div>
              <div key={active.id} className="landing-routine-preview">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-selection px-3 py-1 text-xs font-bold text-primary">
                    <CheckCircle2 size={14} className="landing-routine-check" aria-hidden="true" />
                    {active.solutionTag}
                  </span>
                  <span className="text-xs font-semibold text-muted tabular-nums">
                    {active.number} / 04 · {active.badge}
                  </span>
                </div>

                <h3 className="mb-0 mt-4 font-display text-2xl text-ink">
                  {active.solutionTitle}
                </h3>
                <p className="mb-5 mt-2 text-sm leading-6 text-muted">
                  {active.solutionText}
                </p>

                <ScenarioMockup preview={active.preview} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ScenarioMockup({ preview }: { preview: RoutineScenario["preview"] }) {
  if (preview === "schedule") {
    return (
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-primary">
          <CalendarDays size={15} aria-hidden="true" />
          <span>Horários da Semana · Igreja Matriz</span>
        </div>
        <div className="grid gap-2 text-sm">
          {[
            ["Domingo", "07h · 09h30 · 19h"],
            ["Quarta-feira", "19h30 (Missa e Novena)"],
            ["Confissões", "Qui e Sáb · 09h às 11h"],
          ].map(([day, time]) => (
            <div key={day} className="flex items-center justify-between rounded-xl bg-selection/55 px-3 py-2">
              <span className="font-semibold text-ink">{day}</span>
              <span className="tabular-nums text-muted">{time}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (preview === "notice") {
    return (
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-primary">
          <MessageCircle size={15} aria-hidden="true" />
          <span>Avisos e Canais Oficiais</span>
        </div>
        <div className="rounded-xl border border-primary/20 bg-selection/55 p-3">
          <p className="m-0 text-xs font-bold uppercase text-primary">Em destaque</p>
          <p className="mb-0 mt-1 text-sm font-semibold text-ink">
            Inscrições abertas para a Catequese 2027
          </p>
        </div>
        <div className="mt-2.5 flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs font-semibold text-muted">
          <span>Secretaria no WhatsApp</span>
          <span className="text-primary">Abrir →</span>
        </div>
      </div>
    );
  }

  if (preview === "single-link") {
    return (
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-primary">
          <RefreshCw size={15} aria-hidden="true" />
          <span>Mesmo link em todo lugar</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-selection/55 px-3 py-2.5 text-sm font-semibold text-primary">
          <Link2 size={16} aria-hidden="true" />
          <span>paroquial.app/suaparoquia</span>
        </div>
        <p className="mb-0 mt-3 text-xs leading-5 text-muted">
          Alterou a missa de domingo no painel? Quem abrir o link pela bio do Instagram ou WhatsApp já vê o novo horário.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
      <div className="mb-3 flex items-center gap-2 text-xs font-bold text-primary">
        <MapPin size={15} aria-hidden="true" />
        <span>Igreja Matriz e Capelas</span>
      </div>
      <div className="grid gap-2 text-sm">
        {[
          ["Igreja Matriz", "Centro · Dom 07h e 19h"],
          ["Capela São José", "Bairro Alto · Sáb 18h"],
          ["Capela N. Sra. Aparecida", "Jardim · Dom 08h30"],
        ].map(([name, info]) => (
          <div key={name} className="flex items-center justify-between rounded-xl bg-selection/55 px-3 py-2">
            <span className="font-semibold text-ink">{name}</span>
            <span className="text-xs text-muted">{info}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
