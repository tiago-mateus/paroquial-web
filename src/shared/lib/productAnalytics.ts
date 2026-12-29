import { classifyDevice, isInternalTraffic } from "./analyticsTraffic";

export type ProductEventName =
  | "landing_viewed"
  | "landing_section_viewed"
  | "landing_cta_viewed"
  | "landing_cta_clicked"
  | "landing_demo_opened"
  | "landing_video_played"
  | "landing_contact_clicked"
  | "landing_billing_cycle_changed"
  | "landing_demo_screen_selected"
  | "plan_selected"
  | "checkout_started"
  | "payment_pending"
  | "signup_page_viewed"
  | "signup_started"
  | "signup_submit_attempted"
  | "signup_validation_failed"
  | "signup_api_failed"
  | "account_created"
  | "verification_code_requested"
  | "verification_code_accepted"
  | "verification_code_failed"
  | "email_verified"
  | "parish_created"
  | "dashboard_first_access"
  | "first_church_created"
  | "first_event_created"
  | "first_channel_created"
  | "first_site_preview"
  | "first_paid_feature_used"
  | "first_setup_completed"
  | "assisted_setup_requested"
  | "onboarding_step_completed"
  | "onboarding_dismissed"
  | "onboarding_resumed"
  | "onboarding_completed"
  | "parish_published"
  | "parish_shared"
  | "upgrade_offer_viewed"
  | "upgrade_started"
  | "plan_converted";

export type ProductEventProps = Record<string, string | number | boolean | null | undefined>;

export interface ProductEventPayload {
  event: ProductEventName;
  timestamp: string;
  props: ProductEventProps;
}

export interface AnalyticsHealth {
  queued: number;
  failedAttempts: number;
  lastErrorStatus: number | null;
}

const MAX_RECENT_EVENTS = 50;
const ALLOWED_PROP_KEYS = new Set([
  "plan",
  "cycle",
  "placement",
  "section",
  "step",
  "channel",
  "sessionOrigin",
  "utmMedium",
  "utmCampaign",
  "errorCategory",
  "trigger",
]);
const ACQUISITION_EVENTS = new Set<ProductEventName>(["landing_viewed", "signup_page_viewed", "signup_started"]);

const recentEvents: ProductEventPayload[] = [];
const emittedOnce = new Set<string>();
const visitorKey = "paroquial:analytics:visitor";
const queueKey = "paroquial:analytics:queue";
const originKey = "paroquial:analytics:origin";
const sessionOriginKey = "paroquial:analytics:session_origin";
const utmKey = "paroquial:analytics:utm";

type QueuedEvent = { id: string; visitorId: string; event: ProductEventName; props: ProductEventProps };
let pending: QueuedEvent[] = [];
let visitorId: string | undefined;
let sending = false;
let initialized = false;
let failedAttempts = 0;
let lastErrorStatus: number | null = null;

function sanitizeSlug(raw: string | null | undefined, max = 40): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, max);
  return cleaned || undefined;
}

export function getProductVisitorId() {
  if (typeof window === "undefined" || typeof crypto.randomUUID !== "function") return undefined;
  if (!visitorId) {
    try { visitorId = localStorage.getItem(visitorKey) ?? undefined; } catch { /* Optional storage. */ }
    visitorId ??= crypto.randomUUID();
    try { localStorage.setItem(visitorKey, visitorId); } catch { /* Session-only fallback. */ }
  }
  return visitorId;
}

function persistQueue() {
  try { localStorage.setItem(queueKey, JSON.stringify(pending)); } catch { /* The in-memory queue remains available. */ }
}

async function flush() {
  if (sending) return;
  sending = true;
  try {
    while (pending.length) {
      const item = pending[0];
      const response = await fetch("/api/v1/product-analytics/events", {
        method: "POST",
        credentials: "include",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (!response.ok && response.status !== 422) {
        failedAttempts += 1;
        lastErrorStatus = response.status;
        break;
      }
      if (response.status === 422) {
        failedAttempts += 1;
        lastErrorStatus = 422;
      }
      pending = pending.filter(event => event.id !== item.id);
      persistQueue();
    }
  } catch {
    failedAttempts += 1;
    lastErrorStatus = 0;
  } finally {
    sending = false;
  }
}

function detectCurrentOrigin(): { channel: string; utmMedium?: string; utmCampaign?: string } {
  if (typeof window === "undefined") return { channel: "direct" };
  let channel = "direct";
  let utmMedium: string | undefined;
  let utmCampaign: string | undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = sanitizeSlug(params.get("utm_source"), 40);
    utmMedium = sanitizeSlug(params.get("utm_medium"), 40);
    utmCampaign = sanitizeSlug(params.get("utm_campaign"), 64);
    if (utmSource) {
      channel = `utm:${utmSource}`;
    } else if (document.referrer) {
      const refHost = new URL(document.referrer).hostname.toLowerCase();
      const ownHost = window.location.hostname.toLowerCase();
      if (refHost && refHost !== ownHost) {
        if (refHost.includes("google.")) channel = "google";
        else if (refHost.includes("bing.")) channel = "bing";
        else if (refHost.includes("instagram.")) channel = "instagram";
        else if (refHost.includes("facebook.") || refHost.includes("fb.")) channel = "facebook";
        else if (refHost.includes("whatsapp.")) channel = "whatsapp";
        else if (refHost.includes("youtube.")) channel = "youtube";
        else channel = refHost.replace(/^www\./, "").slice(0, 48);
      }
    }
  } catch { /* Fallback to direct. */ }
  return { channel, utmMedium, utmCampaign };
}

function getAttribution(): { channel: string; sessionOrigin?: string; utmMedium?: string; utmCampaign?: string } {
  if (typeof window === "undefined") return { channel: "direct" };
  const current = detectCurrentOrigin();

  // First-touch origin: written once per browser, never overwritten retroactively.
  let firstChannel: string | undefined;
  try {
    firstChannel = localStorage.getItem(originKey) ?? undefined;
    if (!firstChannel) {
      firstChannel = current.channel;
      localStorage.setItem(originKey, firstChannel);
    }
  } catch {
    firstChannel ??= current.channel;
  }

  // Session origin: captures the current session's entry source separately.
  let sessionChannel: string | undefined;
  try {
    sessionChannel = sessionStorage.getItem(sessionOriginKey) ?? undefined;
    if (!sessionChannel) {
      sessionChannel = current.channel;
      sessionStorage.setItem(sessionOriginKey, sessionChannel);
    }
  } catch {
    sessionChannel ??= current.channel;
  }

  // Persist first UTM medium/campaign if present (never overwrite existing values).
  let storedUtm: { utmMedium?: string; utmCampaign?: string } = {};
  try {
    const raw = localStorage.getItem(utmKey);
    if (raw) storedUtm = JSON.parse(raw) as { utmMedium?: string; utmCampaign?: string };
    const merged = {
      utmMedium: storedUtm.utmMedium ?? current.utmMedium,
      utmCampaign: storedUtm.utmCampaign ?? current.utmCampaign,
    };
    if (merged.utmMedium || merged.utmCampaign) {
      localStorage.setItem(utmKey, JSON.stringify(merged));
    }
    storedUtm = merged;
  } catch { /* Optional storage. */ }

  return {
    channel: firstChannel,
    ...(sessionChannel && sessionChannel !== firstChannel ? { sessionOrigin: sessionChannel } : {}),
    ...(storedUtm.utmMedium ? { utmMedium: storedUtm.utmMedium } : {}),
    ...(storedUtm.utmCampaign ? { utmCampaign: storedUtm.utmCampaign } : {}),
  };
}

function enqueue(event: ProductEventName, props: ProductEventProps) {
  if (import.meta.env.MODE === "test" || typeof window === "undefined" || !getProductVisitorId()) return;
  if (!initialized) {
    initialized = true;
    try {
      pending = JSON.parse(localStorage.getItem(queueKey) ?? "[]");
      if (!Array.isArray(pending)) pending = [];
    } catch { pending = []; }
    visitorId ??= crypto.randomUUID();
    try { localStorage.setItem(visitorKey, visitorId); } catch { /* Session-only fallback. */ }
    window.addEventListener("online", () => void flush());
    window.addEventListener("pagehide", () => void flush());
  }

  const enrichedProps = ACQUISITION_EVENTS.has(event) && !props.channel
    ? { ...getAttribution(), ...props }
    : props;
  const allowed = Object.fromEntries(
    Object.entries(enrichedProps).filter(([key, value]) => ALLOWED_PROP_KEYS.has(key) && value !== undefined),
  );
  const metadata = {
    device: classifyDevice(navigator.userAgent, navigator.maxTouchPoints),
    ...(isInternalTraffic() ? { traffic: "internal" } : {}),
  };
  pending.push({ id: crypto.randomUUID(), visitorId: visitorId!, event, props: { ...allowed, ...metadata } });
  pending = pending.slice(-250);
  persistQueue();
  void flush();
}

/**
 * Lightweight, PII-free product analytics dispatcher.
 * Emits a browser CustomEvent so any provider can subscribe without coupling product components.
 */
export function trackProductEvent(
  event: ProductEventName,
  props: ProductEventProps = {},
  options?: { onceKey?: string },
) {
  if (options?.onceKey) {
    const key = `${event}:${options.onceKey}`;
    if (emittedOnce.has(key)) return;
    emittedOnce.add(key);
  }

  const payload: ProductEventPayload = {
    event,
    timestamp: new Date().toISOString(),
    props,
  };

  recentEvents.push(payload);
  try { enqueue(event, props); } catch { /* Analytics must never block the product. */ }
  if (recentEvents.length > MAX_RECENT_EVENTS) {
    recentEvents.shift();
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<ProductEventPayload>("paroquial:analytics", { detail: payload }));
  }

  if (import.meta.env.DEV && import.meta.env.MODE !== "test") {
    console.debug("[analytics]", payload.event, payload.props);
  }
}

export function getAnalyticsHealth(): AnalyticsHealth {
  return { queued: pending.length, failedAttempts, lastErrorStatus };
}

export function getRecentProductEvents(): readonly ProductEventPayload[] {
  return recentEvents;
}

export function clearRecentProductEvents() {
  recentEvents.length = 0;
  emittedOnce.clear();
}
