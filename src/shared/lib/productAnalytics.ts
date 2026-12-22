export type ProductEventName =
  | "landing_viewed"
  | "landing_cta_clicked"
  | "landing_demo_opened"
  | "landing_video_played"
  | "landing_contact_clicked"
  | "landing_billing_cycle_changed"
  | "landing_demo_screen_selected"
  | "plan_selected"
  | "checkout_started"
  | "payment_pending"
  | "signup_started"
  | "account_created"
  | "email_verified"
  | "parish_created"
  | "dashboard_first_access"
  | "first_church_created"
  | "first_event_created"
  | "first_channel_created"
  | "first_site_preview"
  | "first_paid_feature_used"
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

const MAX_RECENT_EVENTS = 50;
const recentEvents: ProductEventPayload[] = [];
const visitorKey = "paroquial:analytics:visitor";
const queueKey = "paroquial:analytics:queue";
type QueuedEvent = { id: string; visitorId: string; event: ProductEventName; props: ProductEventProps };
let pending: QueuedEvent[] = [];
let visitorId: string | undefined;
let sending = false;
let initialized = false;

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
      const response = await fetch("/api/v1/product-analytics/events", { method: "POST", credentials: "include", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(item) });
      if (!response.ok && response.status !== 422) break;
      pending = pending.filter(event => event.id !== item.id);
      persistQueue();
    }
  } catch { /* Retry on the next event or when connectivity returns. */ }
  finally { sending = false; }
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
  const allowed = Object.fromEntries(Object.entries(props).filter(([key]) => ["plan", "cycle", "placement", "step", "channel"].includes(key)));
  pending.push({ id: crypto.randomUUID(), visitorId: visitorId!, event, props: allowed });
  pending = pending.slice(-250);
  persistQueue();
  void flush();
}

/**
 * Lightweight, PII-free product analytics dispatcher.
 * Emits a browser CustomEvent so any provider (PostHog, Vercel Analytics, custom API)
 * can subscribe without coupling product components to a specific vendor.
 */
export function trackProductEvent(event: ProductEventName, props: ProductEventProps = {}) {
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

export function getRecentProductEvents(): readonly ProductEventPayload[] {
  return recentEvents;
}

export function clearRecentProductEvents() {
  recentEvents.length = 0;
}
