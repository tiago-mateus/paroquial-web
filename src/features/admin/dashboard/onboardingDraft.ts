import { z } from "zod";
import { shiftDateKey, wallClockNow, wallDateKey, wallTimeLabel } from "../../../shared/lib/parishTime";
import type { CreateEventRequest } from "../../../shared/api/events";

export const onboardingSteps = ["event", "contact", "church", "appearance", "review"] as const;
export type OnboardingStep = typeof onboardingSteps[number];

const draftSchema = z.object({
  step: z.enum(onboardingSteps),
  church: z.object({ nome: z.string(), endereco: z.string(), latitude: z.number(), longitude: z.number(), urlImg: z.string(), telefone: z.string().nullable(), tipo: z.literal("matriz") }),
  masses: z.array(z.object({ day: z.number().int().min(0).max(6), time: z.string() })).min(1).max(6),
  massLocation: z.string(),
  contactType: z.enum(["whatsapp", "phone", "email"]),
  contact: z.string(),
  photo: z.string(),
  theme: z.object({ primary: z.string(), accent: z.string(), canvas: z.string() }).nullable().default(null),
  appearanceReviewed: z.boolean(),
});
export type OnboardingDraft = z.infer<typeof draftSchema>;

const storageKey = (slug: string) => `paroquial:initial-setup:${slug}`;
const draftEnvelope = z.object({ expiresAt: z.number(), draft: draftSchema });
const draftLifetime = 7 * 24 * 60 * 60 * 1000;

export function readOnboardingDraft(slug: string, step: OnboardingStep): OnboardingDraft {
  try {
    const parsed = draftEnvelope.safeParse(JSON.parse(localStorage.getItem(storageKey(slug)) ?? "null"));
    if (parsed.success && parsed.data.expiresAt > Date.now()) return parsed.data.draft;
  } catch { /* Storage is optional. */ }
  return {
    step, church: { nome: "Igreja Matriz", endereco: "", latitude: 0, longitude: 0, urlImg: "", telefone: null, tipo: "matriz" },
    masses: [{ day: 0, time: "" }], massLocation: "Igreja Matriz", contactType: "whatsapp", contact: "", photo: "", theme: null, appearanceReviewed: false,
  };
}

export function saveOnboardingDraft(slug: string, draft: OnboardingDraft) {
  try { localStorage.setItem(storageKey(slug), JSON.stringify({ expiresAt: Date.now() + draftLifetime, draft })); } catch { /* The current step remains available. */ }
}

export function clearOnboardingDraft(slug: string) {
  try { localStorage.removeItem(storageKey(slug)); } catch { /* Storage is optional. */ }
}

const pendingPlanSchema = z.object({
  plan: z.enum(["premium", "pro"]),
  cycle: z.enum(["monthly", "annual"]),
});
export type PendingPlanIntent = z.infer<typeof pendingPlanSchema>;
const pendingPlanKey = (slug: string) => `paroquial:pending-plan:${slug}`;

export function savePendingPlan(slug: string, intent: PendingPlanIntent) {
  try { localStorage.setItem(pendingPlanKey(slug), JSON.stringify(intent)); } catch { /* Storage is optional. */ }
}

export function readPendingPlan(slug: string): PendingPlanIntent | null {
  try {
    const parsed = pendingPlanSchema.safeParse(JSON.parse(localStorage.getItem(pendingPlanKey(slug)) ?? "null"));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function clearPendingPlan(slug: string) {
  try { localStorage.removeItem(pendingPlanKey(slug)); } catch { /* Storage is optional. */ }
}

export function massSchedule(rows: OnboardingDraft["masses"], location: string, now = new Date()): CreateEventRequest[] {
  const wallNow = wallClockNow(now);
  const today = wallDateKey(wallNow);
  const weekday = new Date(wallNow).getUTCDay();
  const seen = new Set<string>();
  return rows.map(row => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)) throw new Error("Informe um horário válido para cada missa.");
    const key = `${row.day}:${row.time}`;
    if (seen.has(key)) throw new Error("Há dois horários iguais. Remova o horário repetido.");
    seen.add(key);
    let days = (row.day - weekday + 7) % 7;
    if (days === 0 && row.time <= wallTimeLabel(wallNow)) days = 7;
    const first = shiftDateKey(today, days);
    return {
      title: "Santa Missa", type: "missa", location,
      start: `${first}T${row.time}:00`, repeat: "weekly", repeatWeekdays: [row.day],
      repeatUntil: shiftDateKey(today, 364),
    };
  });
}
