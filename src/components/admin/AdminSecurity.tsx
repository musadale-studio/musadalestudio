import { useState } from "react";
import { Fingerprint, Loader2, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TotpEnrollment } from "./TotpEnrollment";
import { describeMfaError, factorLabel, passkeySupported, registerPasskey, removeFactor, type AdminFactor } from "@/lib/adminMfa";

/** Settings → Security: see, add and remove the factors that unlock /admin. */
export function AdminSecurity({ factors, onChanged }: { factors: AdminFactor[]; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [addingTotp, setAddingTotp] = useState(false);

  const addPasskey = async () => {
    setBusy("add-passkey");
    try {
      await registerPasskey("Passkey");
      toast.success("Passkey added");
      onChanged();
    } catch (err) {
      toast.error("Could not add passkey", { description: describeMfaError(err) });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (f: AdminFactor) => {
    if (factors.length <= 1) {
      toast.error("Add another method first — removing your only one would lock you out of admin.");
      return;
    }
    setBusy(f.id);
    try {
      await removeFactor(f.id);
      toast.success(`${factorLabel(f)} removed`);
      onChanged();
    } catch (err) {
      toast.error("Could not remove", { description: (err as Error).message });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="bg-card/50 border-border/50 max-w-xl">
      <CardHeader>
        <CardTitle>Admin sign-in methods</CardTitle>
        <CardDescription>
          Any one of these unlocks the admin panel. Keep at least two (e.g. a passkey and an authenticator app) so a
          lost device can't lock you out.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y divide-border rounded-lg border border-border">
          {factors.map((f) => (
            <li key={f.id} className="flex items-center gap-3 p-3">
              {f.factor_type === "webauthn" ? <Fingerprint className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
              <div className="flex-1">
                <p className="text-sm font-medium">{factorLabel(f)}</p>
                <p className="text-xs text-muted-foreground">Added {new Date(f.created_at).toLocaleDateString()}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Remove ${factorLabel(f)}`} disabled={!!busy} onClick={() => remove(f)}>
                {busy === f.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </Button>
            </li>
          ))}
        </ul>

        {addingTotp ? (
          <TotpEnrollment
            onDone={() => {
              setAddingTotp(false);
              onChanged();
            }}
            onCancel={() => setAddingTotp(false)}
          />
        ) : (
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" className="gap-2 flex-1" disabled={!passkeySupported() || !!busy} onClick={addPasskey}>
              {busy === "add-passkey" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
              Add a passkey
            </Button>
            <Button variant="outline" className="gap-2 flex-1" disabled={!!busy} onClick={() => setAddingTotp(true)}>
              <Smartphone className="h-4 w-4" />
              Add authenticator app
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
