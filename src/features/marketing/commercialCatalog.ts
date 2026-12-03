import { money } from "./offer";

export const commercialCycles = ["monthly", "annual"] as const;
export type CommercialCycle = typeof commercialCycles[number];
export const cycleLabels = { monthly: "Mensal", annual: "Anual" } as const;

export type CommercialPlan = {
  id: "free" | "basic" | "premium" | "pro";
  name: string;
  description: string;
  monthly: number;
  annual: number;
  limits: { channels: number | null; events: number | null; churches: number | null; highlights: number };
};

export const commercialPlans: readonly CommercialPlan[] = [
  { id: "free", name: "Gratuito", description: "Para colocar a Matriz e seus horários na internet.", monthly: 0, annual: 0, limits: { channels: 3, events: 30, churches: 1, highlights: 0 } },
  { id: "basic", name: "Básico", description: "Para organizar a agenda e reunir as capelas da paróquia.", monthly: 2790, annual: 27000, limits: { channels: 10, events: 120, churches: 10, highlights: 3 } },
  { id: "premium", name: "Premium", description: "Para equipes que divulgam festas, campanhas e celebrações o ano todo.", monthly: 4990, annual: 49000, limits: { channels: 30, events: 400, churches: 30, highlights: 10 } },
  { id: "pro", name: "Pro", description: "Para paróquias e santuários com grande volume de programação.", monthly: 7990, annual: 79000, limits: { channels: null, events: null, churches: null, highlights: 20 } },
] as const;



export const capacityRows = [
  ["channels", "Canais oficiais"],
  ["events", "Eventos por mês"],
  ["churches", "Igrejas e capelas"],
  ["highlights", "Destaques ativos"],
] as const;

export function capacityLabel(plan: CommercialPlan, resource: keyof CommercialPlan["limits"]) {
  const value = plan.limits[resource];
  if (value === null) return "Sem teto comercial previsto";
  if (value === 0) return "Sem destaques";
  if (resource === "churches" && value === 1) return "1 (Matriz)";
  return String(value);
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
