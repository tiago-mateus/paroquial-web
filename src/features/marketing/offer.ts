export type PlanId = "basic" | "premium" | "pro";

export const plans: {
  id: PlanId;
  name: string;
  monthly: number;
  description: string;
  popular?: boolean;
  features: { label: string; pending?: boolean }[];
}[] = [
  {
    id: "basic",
    name: "Essencial",
    monthly: 29.9,
    description: "Para organizar capelas, agenda ilimitada, campanhas e Mural de Orações.",
    features: [
      { label: "Até 15 igrejas e capelas" },
      { label: "Eventos e canais oficiais ilimitados" },
      { label: "Até 10 destaques de campanhas" },
      { label: "Todos os 6 estilos visuais e cores personalizadas" },
      { label: "Mural de Orações com moderação" },
      { label: "Estatísticas de acesso e cliques no painel" },
    ],
  },
  {
    id: "premium",
    name: "Essencial",
    monthly: 29.9,
    popular: true,
    description: "Para organizar capelas, agenda ilimitada, campanhas, Mural de Orações e estatísticas.",
    features: [
      { label: "Até 15 igrejas e capelas" },
      { label: "Eventos e canais oficiais ilimitados" },
      { label: "Até 10 destaques de campanhas" },
      { label: "Todos os 6 estilos visuais e cores personalizadas" },
      { label: "Mural de Orações com moderação" },
      { label: "Estatísticas de acesso e cliques no painel" },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 49.9,
    description: "Para grandes paróquias e equipes maiores com igrejas ilimitadas e suporte prioritário.",
    features: [
      { label: "Igrejas e capelas ilimitadas" },
      { label: "Eventos e canais oficiais ilimitados" },
      { label: "Até 20 destaques de campanhas" },
      { label: "Todos os 6 estilos visuais e cores personalizadas" },
      { label: "Mural de Orações e estatísticas completas" },
      { label: "Implantação assistida e suporte prioritário" },
    ],
  },
];

export const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const offer = {
  subscriptionUrl:
    import.meta.env.VITE_SUBSCRIPTION_URL?.trim() ||
    "https://wa.me/5585992180534",
};

export function subscriptionHref(
  period: "monthly" | "annual" = "monthly",
  planId?: PlanId,
  intent: "subscription" | "demo" | "institutional" = "subscription",
) {
  try {
    const url = new URL(offer.subscriptionUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    const plan = intent === "subscription" ? plans.find((item) => item.id === planId) : undefined;
    if (
      ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)
    ) {
      const request =
        intent === "demo"
          ? "Olá! Gostaria de conhecer o Paroquial e entender qual plano atende à nossa paróquia."
          : intent === "institutional"
            ? "Olá! Gostaria de conversar sobre uma solução institucional do Paroquial."
            : "Quero conhecer as condições de assinatura do Paroquial.";
      const interest = plan
        ? ` Tenho interesse no plano ${plan.name}, por ${money(plan.monthly)}/mês.`
        : "";
      const existing = intent === "subscription" ? url.searchParams.get("text")?.trim() : undefined;
      url.searchParams.set(
        "text",
        [existing, request + interest].filter(Boolean).join("\n"),
      );
    } else {
      url.searchParams.set("period", period);
      if (plan) url.searchParams.set("plan", plan.id);
      if (intent !== "subscription") {
        url.searchParams.delete("plan");
        url.searchParams.set("intent", intent);
      }
    }
    return url.toString();
  } catch {
    return undefined;
  }
}
