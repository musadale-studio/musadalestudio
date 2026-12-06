import { useState } from "react";
import { Fingerprint, KeyRound, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TotpEnrollment } from "./TotpEnrollment";
import {
  factorLabel,
  passkeySupported,
  registerPasskey,
  verifyPasskey,
  verifyTotp,
  type AdminFactor,
} from "@/lib/adminMfa";

type Props =
  | { mode: "enroll"; onUnlocked: () => void }
  | { mode: "verify"; factors: AdminFactor[]; onUnlocked: () => void };

/**
 * The /admin gate. First visit: create a passkey (or an authenticator app).
 * Later visits: unlock with one of the enrolled factors.
 */
export function AdminUnlock(props: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [showTotpSetup, setShowTotpSetup] = useState(false);
  const [code, setCode] = useState("");

  const run = async (key: string, fn: () => Promise<void>, success: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(success);
      props.onUnlocked();
    } catch (err) {
      const message = (err as Error).message || "Something went wrong";
      // The browser throws NotAllowedError when the passkey prompt is dismissed.
      toast.error(/NotAllowed|cancel|abort/i.test(message) ? "Passkey prompt was cancelled" : message);
    } finally {
      setBusy(null);
    }
  };

  const supported = passkeySupported();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border/50 bg-background/95 backdrop-blur">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
            {props.mode === "enroll" ? <ShieldCheck className="h-6 w-6 text-primary" /> : <KeyRound className="h-6 w-6 text-primary" />}
          </div>
          <CardTitle className="text-2xl">{props.mode === "enroll" ? "Secure admin access" : "Unlock admin"}</CardTitle>
          <CardDescription>
            {props.mode === "enroll"
              ? "Admin access needs a passkey that only you hold. Create one now — it lives on this device (fingerprint, face or PIN) and is never shared."
              : "Confirm it's you with your passkey or authenticator app."}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {props.mode === "enroll" && !showTotpSetup && (
            <>
              <Button
                className="w-full gap-2"
                disabled={!supported || !!busy}
                onClick={() => run("passkey", () => registerPasskey("Passkey"), "Passkey created — admin unlocked")}
              >
                {busy === "passkey" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
                Create a passkey
              </Button>
              {!supported && (
                <p className="text-xs text-muted-foreground text-center">This browser can't create passkeys. Use an authenticator app instead.</p>
              )}
              <Button variant="outline" className="w-full gap-2" disabled={!!busy} onClick={() => setShowTotpSetup(true)}>
                <Smartphone className="h-4 w-4" />
                Use an authenticator app instead
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Tip: after unlocking, add a second method in Settings → Security so a lost device can't lock you out.
              </p>
            </>
          )}

          {props.mode === "enroll" && showTotpSetup && (
            <TotpEnrollment onDone={props.onUnlocked} onCancel={() => setShowTotpSetup(false)} />
          )}

          {props.mode === "verify" && (
            <>
              {props.factors
                .filter((f) => f.factor_type === "webauthn")
                .map((f) => (
                  <Button
                    key={f.id}
                    className="w-full gap-2"
                    disabled={!supported || !!busy}
                    onClick={() => run(f.id, () => verifyPasskey(f.id), "Welcome back, Admin")}
                  >
                    {busy === f.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
                    Unlock with {factorLabel(f)}
                  </Button>
                ))}

              {props.factors
                .filter((f) => f.factor_type === "totp")
                .slice(0, 1)
                .map((f) => (
                  <form
                    key={f.id}
                    className="space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run(f.id, () => verifyTotp(f.id, code), "Welcome back, Admin").finally(() => setCode(""));
                    }}
                  >
                    <Input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="6-digit code from your authenticator app"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                      className="text-center font-mono"
                      aria-label="6-digit code"
                    />
                    <Button type="submit" variant="outline" className="w-full" disabled={!!busy || code.length !== 6}>
                      {busy === f.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify code"}
                    </Button>
                  </form>
                ))}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
