import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { describeMfaError, nextFactorName } from "./adminMfa";

describe("nextFactorName", () => {
  it("uses the base name when free", () => {
    expect(nextFactorName("Passkey", [])).toBe("Passkey");
    expect(nextFactorName("Passkey", ["Authenticator app"])).toBe("Passkey");
  });

  it("numbers duplicates (case-insensitive) and fills gaps", () => {
    expect(nextFactorName("Passkey", ["passkey"])).toBe("Passkey 2");
    expect(nextFactorName("Passkey", ["Passkey", "Passkey 2"])).toBe("Passkey 3");
    expect(nextFactorName("Passkey", ["Passkey", "Passkey 3"])).toBe("Passkey 2");
  });
});

describe("describeMfaError", () => {
  it("explains passkeys being switched off on the server", () => {
    expect(describeMfaError({ code: "mfa_webauthn_enroll_not_enabled", message: "MFA enroll is disabled for WebAuthn" })).toMatch(/authenticator app/);
  });
  it("recognises a cancelled passkey prompt", () => {
    expect(describeMfaError(new Error("NotAllowedError: The operation either timed out or was not allowed"))).toBe("Passkey prompt was cancelled");
  });
  it("falls back to the original message", () => {
    expect(describeMfaError(new Error("Invalid TOTP code entered"))).toBe("Invalid TOTP code entered");
  });
});
