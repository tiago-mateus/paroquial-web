export type Scope = "unmarked" | "all" | "marked";
export type Bucket = { bucket: string; views: number; visitors: number; starts: number; interactions: number };
export type Journey = { number: number; views: number; starts: number; interactions: number; returning: boolean; device: string; channel: string; firstView: string; lastView: string; lastActivity?: string };

export const nf = new Intl.NumberFormat("pt-BR");
const originLabels: Record<string, string> = { direct: "Direto ou origem não identificada", google: "Google", bing: "Bing", facebook: "Facebook", instagram: "Instagram", whatsapp: "WhatsApp", youtube: "YouTube", other: "Outras origens" };
export function trafficOriginLabel(channel: string) {
  if (channel.startsWith("utm:dot_validacao_")) return "Teste de validação";
  return originLabels[channel] ?? (channel.startsWith("utm:") ? `Campanha: ${channel.slice(4)}` : channel);
}
export const deviceLabels: Record<string,string> = { mobile: "Celular", tablet: "Tablet", desktop: "Computador", unknown: "Não registrado" };
export const countLabel = (value: number, singular: string, plural: string) => `${nf.format(value)} ${value === 1 ? singular : plural}`;
export const shortDate = (date: string) => date.slice(8,10) + "/" + date.slice(5,7);
export const dateTime = (date: string) => shortDate(date) + " às " + date.slice(11);
