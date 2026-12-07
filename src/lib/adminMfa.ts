import type { Factor } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/**
 * Admin access = profiles.is_admin AND a session verified with a second factor
 * (aal2). The server enforces it in public.is_admin() (see
 * supabase/migrations/20261202000000_admin_mfa.sql); this module drives the UI.
 *
 * Supported factors:
 *  - "webauthn": a passkey (Windows Hello / Touch ID / phone / security key).
 *    The private key never leaves your device, so nobody else can know it.
 *  - "totp": an authenticator app (backup in case the passkey device is lost).
 */

export type AdminFactor = Pick<Factor, "id" | "factor_type" | "friendly_name" | "status" | "created_at">;

export type AdminGateState =
  | { kind: "signed-out" }
  | { kind: "not-admin" }
  | { kind: "needs-enrollment" } // admin account, no verified factor yet
  | { kind: "needs-verification"; factors: AdminFactor[] } // has factors, session is aal1
  | { kind: "unlocked"; factors: AdminFactor[] };

export const passkeySupported = () =>
  typeof window !== "undefined" && !!window.PublicKeyCredential && window.isSecureContext;

/** Verified factors on the current account. */
export async function listVerifiedFactors(): Promise<AdminFactor[]> {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return (data?.all ?? []).filter((f) => f.status === "verified");
}

/** Works out which admin screen to show. Server-side checks still apply to every write. */
export async function getAdminGateState(): Promise<AdminGateState> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return { kind: "signed-out" };

  const { data: isAdminAccount, error } = await supabase.rpc("is_admin_account");
  if (error || !isAdminAccount) return { kind: "not-admin" };

  const factors = await listVerifiedFactors();
  if (factors.length === 0) return { kind: "needs-enrollment" };

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal2") {
    // Double-check with the server (the source of truth for admin access).
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (isAdmin) return { kind: "unlocked", factors };
  }
  return { kind: "needs-verification", factors };
}

/**
 * Supabase requires factor names to be unique per user. Returns `base`, or
 * "base 2", "base 3", … if that name is taken.
 */
export function nextFactorName(base: string, taken: string[]): string {
  const used = new Set(taken.map((n) => n.toLowerCase()));
  if (!used.has(base.toLowerCase())) return base;
  for (let i = 2; ; i++) if (!used.has(`${base} ${i}`.toLowerCase())) return `${base} ${i}`;
}

async function uniqueFactorName(base: string): Promise<string> {
  const { data } = await supabase.auth.mfa.listFactors();
  return nextFactorName(base, (data?.all ?? []).map((f) => f.friendly_name ?? ""));
}

/** Removes half-finished enrollments (e.g. a passkey prompt that was cancelled). */
async function removeUnverifiedFactors() {
  const { data } = await supabase.auth.mfa.listFactors();
  for (const f of data?.all ?? []) {
    if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
}

/** Creates a passkey on this device and verifies it (raises the session to aal2). */
export async function registerPasskey(baseName = "Passkey"): Promise<void> {
  await removeUnverifiedFactors();
  const friendlyName = await uniqueFactorName(baseName);
  const { error } = await supabase.auth.mfa.webauthn.register({ friendlyName });
  if (error) {
    await removeUnverifiedFactors();
    throw error;
  }
}

/** Unlocks with an existing passkey. */
export async function verifyPasskey(factorId: string): Promise<void> {
  const { error } = await supabase.auth.mfa.webauthn.authenticate({ factorId });
  if (error) throw error;
}

/** Starts authenticator-app enrollment; returns the QR code + secret to show once. */
export async function startTotpEnrollment(baseName = "Authenticator app") {
  await removeUnverifiedFactors();
  const friendlyName = await uniqueFactorName(baseName);
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName });
  if (error) throw error;
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Verifies a 6-digit code (finishes TOTP enrollment, or unlocks with an existing TOTP factor). */
export async function verifyTotp(factorId: string, code: string): Promise<void> {
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
  if (error) throw error;
}

/** Abandons an unfinished authenticator-app enrollment. */
export async function cancelTotpEnrollment(factorId: string): Promise<void> {
  await supabase.auth.mfa.unenroll({ factorId });
}

/** Removes a factor (requires an unlocked/aal2 session). */
export async function removeFactor(factorId: string): Promise<void> {
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throw error;
}

/** Turns MFA errors into plain messages (e.g. passkeys switched off on the server). */
export function describeMfaError(err: unknown): string {
  const e = err as { message?: string; code?: string };
  const text = `${e?.code ?? ""} ${e?.message ?? ""}`;
  if (/webauthn|passkey/i.test(text) && /not.?enabled|disabled|unsupported/i.test(text)) {
    return "Passkeys aren't switched on for this site yet. Use an authenticator app instead.";
  }
  if (/NotAllowed|cancel|abort/i.test(text)) return "Passkey prompt was cancelled";
  return e?.message || "Something went wrong";
}

export const factorLabel = (f: AdminFactor) =>
  `${f.friendly_name || (f.factor_type === "webauthn" ? "Passkey" : "Authenticator app")}`;
