import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cancelTotpEnrollment, startTotpEnrollment, verifyTotp } from "@/lib/adminMfa";

/** Authenticator-app setup: shows a QR code + secret once, then confirms a 6-digit code. */
export function TotpEnrollment({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [enrollment, setEnrollment] = useState<{ factorId: string; qrCode: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    startTotpEnrollment()
      .then((e) => !cancelled && setEnrollment(e))
      .catch((err) => {
        toast.error("Could not start authenticator setup", { description: err.message });
        onCancel();
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment) return;
    setBusy(true);
    try {
      await verifyTotp(enrollment.factorId, code);
      toast.success("Authenticator app added");
      onDone();
    } catch (err) {
      toast.error("That code didn't work", { description: (err as Error).message });
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (enrollment) await cancelTotpEnrollment(enrollment.factorId);
    onCancel();
  };

  if (!enrollment) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <form onSubmit={confirm} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Scan this with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, …), then
        enter the 6-digit code it shows.
      </p>
      <div className="mx-auto w-44 h-44 rounded-lg bg-white p-2">
        <img src={enrollment.qrCode} alt="Authenticator QR code" className="w-full h-full" />
      </div>
      <p className="text-xs text-muted-foreground text-center break-all">
        Can't scan? Enter this key: <span className="font-mono text-foreground" data-testid="totp-secret">{enrollment.secret}</span>
      </p>
      <Input
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="123456"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        className="text-center tracking-[0.5em] font-mono"
        aria-label="6-digit code"
      />
      <div className="flex gap-2">
        <Button type="button" variant="ghost" className="flex-1" onClick={cancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" disabled={busy || code.length !== 6}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm"}
        </Button>
      </div>
    </form>
  );
}
