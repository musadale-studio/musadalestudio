import { useState, useEffect } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type WebsiteSection = Tables<"website_sections">;

const byOrder = (a: WebsiteSection, b: WebsiteSection) => a.order_index - b.order_index;

/**
 * Loads the CMS sections for a page (by slug) and keeps them live via Supabase
 * realtime. The realtime channel is removed when the page unmounts or the slug changes.
 */
export function useCMS(pageSlug: string) {
  const [sections, setSections] = useState<WebsiteSection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let channel: RealtimeChannel | null = null;

    const setup = async () => {
      setSections([]); // don't show the previous page's sections while loading
      setLoading(true);
      try {
        const { data: page, error: pageError } = await supabase
          .from("website_pages")
          .select("id")
          .eq("slug", pageSlug)
          .maybeSingle();

        if (pageError || !page) {
          if (pageError) console.error(`CMS page "${pageSlug}" failed to load:`, pageError);
          return;
        }

        const { data, error } = await supabase
          .from("website_sections")
          .select("*")
          .eq("page_id", page.id)
          .order("order_index");

        if (cancelled) return;
        if (error) console.error("Error fetching CMS sections:", error);
        else setSections(data ?? []);

        channel = supabase
          .channel(`cms-${pageSlug}`)
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "website_sections", filter: `page_id=eq.${page.id}` },
            (payload) => {
              if (payload.eventType === "INSERT") {
                setSections((prev) => [...prev, payload.new as WebsiteSection].sort(byOrder));
              } else if (payload.eventType === "UPDATE") {
                const updated = payload.new as WebsiteSection;
                setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)).sort(byOrder));
              } else if (payload.eventType === "DELETE") {
                const removedId = (payload.old as Partial<WebsiteSection>).id;
                setSections((prev) => prev.filter((s) => s.id !== removedId));
              }
            },
          )
          .subscribe();

        // Unmounted while subscribing: clean up immediately.
        if (cancelled && channel) supabase.removeChannel(channel);
      } catch (err) {
        console.error("CMS hook error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    setup();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [pageSlug]);

  return { sections, loading };
}
