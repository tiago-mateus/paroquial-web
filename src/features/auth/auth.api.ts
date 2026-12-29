import { z } from 'zod';
import { apiFetch } from '../../shared/api/http';
import { getProductVisitorId } from '../../shared/lib/productAnalytics';

import { freemiumEnabled, launchMode } from "../../shared/launchMode";

const launchSessionPath = "/api/launch-session";
const sessionSchema = z.object({
  user: z.object({ id: z.string(), name: z.string(), email: z.string() }),
  adminTenants: z.array(z.object({ id: z.string(), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), name: z.string(), role: z.string() })),
  emailVerified: z.boolean().optional(),
  platformAdmin: z.boolean().optional(),
  platformAdminEligible: z.boolean().optional(),
  onboardingRequired: z.boolean().optional(),
  linkedParishVerificationRequired: z.boolean().optional(),
});

export type LoginSession = z.infer<typeof sessionSchema>;
export async function getSession(): Promise<LoginSession> {
  if (!freemiumEnabled || !launchMode) {
    return apiFetch<unknown>(launchMode ? launchSessionPath : "/api/v1/auth/me").then(sessionSchema.parse);
  }
  try {
    return await apiFetch<unknown>("/api/v1/auth/me").then(sessionSchema.parse);
  } catch (error) {
    if (errorCode(error) !== "UNAUTHORIZED") throw error;
    try {
      return await apiFetch<unknown>(launchSessionPath).then(sessionSchema.parse);
    } catch (legacyError) {
      if (errorCode(legacyError) === "AUTH_UNAVAILABLE") throw error;
      throw legacyError;
    }
  }
}

function errorCode(error: unknown) {
  return error && typeof error === "object" && "code" in error ? String(error.code) : "";
}

export async function login(email: string, password: string, options?: { platformOnly: boolean }): Promise<LoginSession> {
  const request = (path: string) => apiFetch<unknown>(path, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  }).then(sessionSchema.parse);
  if (options?.platformOnly || !launchMode) return request("/api/v1/auth/login");
  if (!freemiumEnabled) return request(launchSessionPath);
  try {
    return await request("/api/v1/auth/login");
  } catch (error) {
    if (!["INVALID_CREDENTIALS", "VALIDATION_ERROR"].includes(errorCode(error))) throw error;
    try {
      return await request(launchSessionPath);
    } catch (legacyError) {
      if (errorCode(legacyError) === "AUTH_UNAVAILABLE") throw error;
      throw legacyError;
    }
  }
}

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
export const googleSignInEnabled = freemiumEnabled && Boolean(googleClientId);

export type GoogleConsent = { termsVersion: string; privacyVersion: string; acceptedTerms: true };
export async function startGoogleSignIn() {
  return apiFetch<unknown>('/api/v1/auth/google/challenge', { method: 'POST' }).then(
    z.object({ clientId: z.string(), nonce: z.string().regex(/^[\w-]{43}$/) }).parse,
  );
}
export async function googleSignIn(credential: string, options: { consent?: GoogleConsent; password?: string } = {}) {
  const visitor = getProductVisitorId();
  return apiFetch<unknown>('/api/v1/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential, ...options }),
    ...(visitor ? { headers: { 'X-Product-Visitor': visitor } } : {}),
  }).then(sessionSchema.extend({ emailVerified: z.boolean() }).parse);
}

export function logout() {
  if (freemiumEnabled) return apiFetch<void>("/api/v1/auth/session", { method: "DELETE" });
  if (launchMode) return apiFetch<void>(launchSessionPath, { method: "DELETE" });
  return apiFetch<void>("/api/v1/auth/logout", { method: "POST" });
}
