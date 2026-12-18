import { money } from "./offer";

export const commercialCycles = ["monthly", "annual"] as const;
export type CommercialCycle = typeof commercialCycles[number];
export const cycleLabels = { monthly: "Mensal", annual: "Anual" } as const;

export type CommercialPlan = {
  id: "free" | "premium" | "pro";
  name: string;
  idealFor: string;
  description: string;
  monthly: number;
  annual: number;
  templatesCount: number;
  limits: { channels: number | null; events: number | null; churches: number | null; highlights: number };
  extras: readonly string[];
};

export const commercialPlans: readonly CommercialPlan[] = [
  {
    id: "free",
    name: "Gratuito",
    idealFor: "Para começar com a Igreja Matriz",
    description: "Coloque os horários da Matriz, a liturgia diária e os contatos essenciais no ar hoje mesmo.",
    monthly: 0,
    annual: 0,
    templatesCount: 2,
    limits: { channels: 3, events: 30, churches: 1, highlights: 0 },
    extras: [
      "Liturgia Diária automática e Confissões",
      "Endereço paroquial.app/suaparoquia",
    ],
  },
  {
    id: "premium",
    name: "Essencial",
    idealFor: "Ideal para a rotina da paróquia e PASCOM",
    description: "Organize capelas, agenda ilimitada, campanhas em destaque, Mural de Orações e estatísticas.",
    monthly: 4990,
    annual: 49000,
    templatesCount: 6,
    limits: { channels: null, events: null, churches: 15, highlights: 10 },
    extras: [
      "Cores e capa fotográfica personalizadas",
      "Mural de Orações com moderação",
      "Estatísticas de acesso e cliques no painel",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    idealFor: "Para grandes paróquias e equipes maiores",
    description: "Capelas, agenda e canais sem limites, até 20 destaques ativos e acompanhamento próximo.",
    monthly: 8990,
    annual: 89000,
    templatesCount: 6,
    limits: { channels: null, events: null, churches: null, highlights: 20 },
    extras: [
      "Tudo do plano Essencial incluso",
      "Implantação assistida pela nossa equipe",
      "Suporte prioritário pelo WhatsApp",
    ],
  },
] as const;

export const capacityRows = [
  ["churches", "Igrejas e capelas"],
  ["events", "Agenda (eventos/mês)"],
  ["channels", "Canais oficiais"],
  ["highlights", "Destaques de campanhas"],
] as const;

export function capacityLabel(plan: CommercialPlan, resource: keyof CommercialPlan["limits"]) {
  const value = plan.limits[resource];
  if (value === null) return "Ilimitado";
  if (value === 0) return "Não incluso";
  if (resource === "churches" && value === 1) return "1 (Matriz)";
  if (resource === "highlights") return `Até ${value} ativos`;
  return `Até ${value}`;
}

export function commercialPrice(plan: CommercialPlan, cycle: CommercialCycle) {
  const monthlyEquivalent = cycle === "annual" ? Math.round(plan.annual / 12) : plan.monthly;
  return {
    equivalent: money(monthlyEquivalent / 100),
    annualTotal: money(plan.annual / 100),
    annualSaving: money((plan.monthly * 12 - plan.annual) / 100),
  };
}

export function commercialRequestPath(plan: CommercialPlan["id"], cycle: CommercialCycle) {
  return `/assinar/interesse?plano=${plan}&ciclo=${cycle}`;
}
