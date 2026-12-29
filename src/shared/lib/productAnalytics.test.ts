import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearRecentProductEvents,
  getRecentProductEvents,
  trackProductEvent,
} from "./productAnalytics";

describe("productAnalytics", () => {
  beforeEach(() => {
    clearRecentProductEvents();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    clearRecentProductEvents();
  });

  it("deduplicates events with the same onceKey", () => {
    trackProductEvent("landing_section_viewed", { section: "planos" }, { onceKey: "planos" });
    trackProductEvent("landing_section_viewed", { section: "planos" }, { onceKey: "planos" });
    trackProductEvent("landing_section_viewed", { section: "duvidas" }, { onceKey: "duvidas" });

    const events = getRecentProductEvents().filter((item) => item.event === "landing_section_viewed");
    expect(events).toHaveLength(2);
    expect(events.map((item) => item.props.section)).toEqual(["planos", "duvidas"]);
  });

  it("distinguishes signup_page_viewed from interactive signup_started", () => {
    trackProductEvent("signup_page_viewed", { plan: "free" }, { onceKey: "free" });
    trackProductEvent("signup_started", { trigger: "interaction", plan: "free" }, { onceKey: "account_form" });
    trackProductEvent("signup_submit_attempted", { step: "account", plan: "free" });
    trackProductEvent("signup_validation_failed", { errorCategory: "validation_email", plan: "free" });

    expect(getRecentProductEvents().map((item) => item.event)).toEqual([
      "signup_page_viewed",
      "signup_started",
      "signup_submit_attempted",
      "signup_validation_failed",
    ]);
  });
});
