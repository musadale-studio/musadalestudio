import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import { nextFactorName } from "./adminMfa";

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
