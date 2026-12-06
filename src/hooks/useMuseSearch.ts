import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface MuseSearchResult {
  id: string;
  muse_name: string;
  photo_url: string | null;
}

/** Searches profiles by muse name (server-side RPC; requires a signed-in user). */
export async function searchMuses(query: string): Promise<MuseSearchResult[]> {
  const { data, error } = await supabase.rpc("search_users_by_muse_name", { search_query: query });
  if (error) throw error;
  return data ?? [];
}

/**
 * Debounced muse search for type-ahead dropdowns. Ignores out-of-order responses.
 * Returns empty results when `query` is blank or `enabled` is false.
 */
export function useDebouncedMuseSearch(query: string, { enabled = true, delayMs = 300 } = {}) {
  const [results, setResults] = useState<MuseSearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!enabled || trimmed.length === 0) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    // Mark as loading right away so UIs don't flash "no results" during the debounce.
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await searchMuses(trimmed);
        if (!cancelled) setResults(data);
      } catch (error) {
        console.error("Muse search error:", error);
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, enabled, delayMs]);

  return { results, loading };
}
