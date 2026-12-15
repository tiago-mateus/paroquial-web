import { PARISH_TIME_ZONE, shiftDateKey, wallClockNow, wallDateKey } from "../../shared/lib/parishTime";

const day = 86_400_000;
const absoluteDate = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  timeZone: PARISH_TIME_ZONE,
});

export function intentionTimeLabel(value: string, now: Date) {
  const created = new Date(value);
  if (!Number.isFinite(created.getTime())) return "Data indisponível";

  const minutes = Math.max(0, Math.floor((now.getTime() - created.getTime()) / 60_000));
  if (minutes === 0) return "Agora";
  if (minutes < 60) return `Há ${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;

  const today = wallDateKey(wallClockNow(now));
  const published = wallDateKey(wallClockNow(created));
  if (published === shiftDateKey(today, -1)) return "Ontem";
  if (published < today) {
    const days = (Date.parse(today) - Date.parse(published)) / day;
    return days < 7 ? `Há ${days} dias` : absoluteDate.format(created);
  }

  const hours = Math.floor(minutes / 60);
  return `Há ${hours} ${hours === 1 ? "hora" : "horas"}`;
}
