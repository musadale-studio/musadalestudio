import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// Configure in .env.local (see .env.example). The fallbacks are the project's
// public URL and anon key — safe to ship to browsers; data is protected by RLS.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "https://kjpgcagmnjvsoqxzzdhv.supabase.co";
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqcGdjYWdtbmp2c29xeHp6ZGh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg4MTg1NjIsImV4cCI6MjA4NDM5NDU2Mn0.6acugvaS0AaxCWI7muvAF0UGpH8tRbzrhFRb7WjBNZU";

// Usage: import { supabase } from "@/integrations/supabase/client";
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
});
