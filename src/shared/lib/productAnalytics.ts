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
