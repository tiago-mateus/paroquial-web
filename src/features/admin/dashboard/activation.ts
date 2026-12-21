import { trackProductEvent, type ProductEventName } from "../../../shared/lib/productAnalytics";
import { offer } from "../../marketing/offer";
import type { CommercialStatus } from "./useCommercialStatus";

export function readDismissed(slug: string, item = "onboarding-dismissed") {
  try { return localStorage.getItem(`paroquial:${item}:${slug}`) === "1"; }
  catch { return false; }
}

export function remember(slug: string, item: string, value = true) {
  try {
    const key = `paroquial:${item}:${slug}`;
    if (value) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch { /* O painel continua disponível sem armazenamento local. */ }
}

export function milestone(slug: string, event: ProductEventName, plan: string, step?: string) {
  const key = "activation-" + event + (step ? "-" + step : "");
  if (readDismissed(slug, key)) return;
  remember(slug, key);
  trackProductEvent(event, { plan, step });
}

export function setupTasks(slug: string, data: CommercialStatus, fallback: {
  hasChurch?: boolean; hasEvent?: boolean; hasChannel?: boolean;
}) {
  const base = "/" + slug + "/admin/";
  const matriz = data.setup?.hasMatriz ?? fallback.hasChurch ?? data.usage.churches > 0;
  const full = data.limits.churches !== null && data.usage.churches >= data.limits.churches;
  const channelFull = data.limits.channels !== null && data.usage.channels >= data.limits.channels;
  return [
    { id: "church", label: "Cadastrar a Matriz", done: matriz,
      text: "Informe o endereço da igreja para que os fiéis possam traçar a rota até ela.",
      href: base + "paroquia/igrejas" + (full ? "" : "?action=new&inicio=matriz") },
    { id: "event", label: "Adicionar a primeira missa", done: data.setup?.hasEvent ?? fallback.hasEvent ?? data.usage.events > 0,
      text: "Cadastre a próxima celebração. Se ela se repetir, configure a frequência uma única vez.",
      href: base + "calendario?action=new&inicio=agenda" },
    { id: "channel", label: "Adicionar contato da secretaria", done: data.setup?.hasChannel ?? fallback.hasChannel ?? data.usage.channels > 0,
      text: "Adicione o WhatsApp ou outro canal oficial e deixe o contato visível na página.",
      href: base + "site/canais" + (channelFull ? "" : "?action=new&inicio=canal") },
  ];
}

export function assistanceUrl(name: string, destination = offer.subscriptionUrl) {
  try {
    const url = new URL(destination);
    if (url.protocol !== "https:" || !["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(url.hostname)) return;
    url.searchParams.set("text", `Olá! Sou responsável por ${name} e gostaria de solicitar a implantação assistida do Paroquial Pro.`);
    return url.href;
  } catch { return; }
}
export function recordCreation(slug: string, data: CommercialStatus | null | undefined, feature: "church" | "event" | "channel" | "highlight") {
  if (!data) return;
  if (feature !== "highlight") {
    milestone(slug, feature === "church" ? "first_church_created" : feature === "event" ? "first_event_created" : "first_channel_created", data.plan);
    if (!data.published) milestone(slug, "onboarding_step_completed", data.plan, feature);
  }
  if (["premium", "pro"].includes(data.plan) &&
      (feature === "highlight" || (feature === "church" && data.usage.churches >= 1))) {
    milestone(slug, "first_paid_feature_used", data.plan);
  }
}
