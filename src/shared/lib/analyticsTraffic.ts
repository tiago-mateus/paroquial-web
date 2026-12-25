const internalKey = "paroquial:analytics:internal";

export function isInternalTraffic(): boolean {
  try { return localStorage.getItem(internalKey) === "1"; }
  catch { return false; }
}

/** Marks future events in this browser only; never rewrites existing records. */
export function setInternalTraffic(enabled: boolean): boolean {
  try {
    if (enabled) localStorage.setItem(internalKey, "1");
    else localStorage.removeItem(internalKey);
    return true;
  } catch { return false; }
}

/** Store only the coarse category, never the original user agent. */
export function classifyDevice(ua: string, touchPoints = 0): "desktop" | "mobile" | "tablet" | "unknown" {
  if (!ua) return "unknown";
  if (/ipad|tablet/i.test(ua) || (/macintosh/i.test(ua) && touchPoints > 1) || (/android/i.test(ua) && !/mobile/i.test(ua))) return "tablet";
  if (/mobile|iphone|ipod|android/i.test(ua)) return "mobile";
  return "desktop";
}
