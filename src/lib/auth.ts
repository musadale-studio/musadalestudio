import { supabase } from "@/integrations/supabase/client";

/**
 * Signs the user out, even when the server-side session is already gone
 * (expired, or revoked by a sign-out elsewhere / password change). In that case
 * supabase-js can refuse to clear the stored session, leaving the user stuck
 * "signed in", so we fall back to clearing it locally and reloading.
 *
 * Returns true if a full page reload was triggered.
 */
export async function signOut(): Promise<boolean> {
  const { error } = await supabase.auth.signOut();
  if (!error) return false;

  const { error: localError } = await supabase.auth.signOut({ scope: "local" });
  if (!localError) return false;

  const storageKey = (supabase.auth as unknown as { storageKey: string }).storageKey;
  localStorage.removeItem(storageKey);
  window.location.assign("/");
  return true;
}
