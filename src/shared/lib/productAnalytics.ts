import { classifyDevice, isInternalTraffic } from "./analyticsTraffic";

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

const originKey = "paroquial:analytics:origin";

function detectOriginChannel(): string {
  if (typeof window === "undefined") return "direct";
  try {
    const cached = localStorage.getItem(originKey);
    if (cached) return cached;
  } catch { /* Optional storage. */ }

  let channel = "direct";
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source")?.trim().toLowerCase();
    if (utmSource) {
      channel = `utm:${utmSource.slice(0, 40)}`;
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

  try { localStorage.setItem(originKey, channel); } catch { /* Optional storage. */ }
  return channel;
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

  const enrichedProps = (event === "landing_viewed" || event === "signup_started") && !props.channel
    ? { ...props, channel: detectOriginChannel() }
    : props;
  const allowed = Object.fromEntries(Object.entries(enrichedProps).filter(([key]) => ["plan", "cycle", "placement", "step", "channel"].includes(key)));
  const metadata = { device: classifyDevice(navigator.userAgent, navigator.maxTouchPoints), ...(isInternalTraffic() ? { traffic: "internal" } : {}) };
  pending.push({ id: crypto.randomUUID(), visitorId: visitorId!, event, props: { ...allowed, ...metadata } });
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
