import { apiFetch } from "./http";

export type LiturgicalReading = {
  data?: string;
  referencia?: string | null;
  cor?: string | null;
  liturgia?: string | null;
  trecho?: string | null;
};

export function getLiturgyDateKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

export function getTodayLiturgy() {
  return apiFetch<LiturgicalReading>("/api/v1/liturgy/today");
}
