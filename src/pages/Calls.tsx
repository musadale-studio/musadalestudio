import { useState, useEffect } from "react";
import { useLatestCallback } from "@/hooks/useLatestCallback";
import { motion } from "framer-motion";
import { EmptyGridPlaceholder } from "@/components/shared/EmptyGridPlaceholder";
import { useApp } from "@/contexts/AppContext";
import { supabase } from "@/integrations/supabase/client";
import { ProjectCard } from "@/components/project/ProjectCard";
import { PROJECT_CARD_COLUMNS, toProjectItem, type ProjectItem } from "@/lib/projects";

export default function Calls() {
  const [activeTab, setActiveTab] = useState<"my-calls" | "join-calls">("my-calls");
  const { user, setIsLoginModalOpen } = useApp();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchMyCalls = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('projects')
        .select(PROJECT_CARD_COLUMNS)
        .eq('user_id', user?.id)
        .eq('status', 'out_for_call')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setProjects((data ?? []).map((p) => toProjectItem(p)));
    } catch (err) {
      console.error('Error fetching calls:', err);
    } finally {
      setIsLoading(false);
    }
  };


  const fetchMyCallsLatest = useLatestCallback(fetchMyCalls);
  useEffect(() => {
    if (user && activeTab === "my-calls") {
      fetchMyCallsLatest();
    }
  }, [user, activeTab, fetchMyCallsLatest]);

  return (
    <div className="p-6 pb-20">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-light tracking-widest text-center uppercase mb-8">
          {activeTab === "my-calls" ? "MY CALLS FOR MUSES" : "JOIN OTHER MUSES' PROJECTS"}
        </h1>

        {/* Toggle Menu */}
        <div className="mb-8 w-full max-w-md mx-auto">
          <div className="grid grid-cols-2 bg-muted/30 rounded-xl h-9 md:h-10 items-center overflow-hidden p-0.5">
            <button
              onClick={() => setActiveTab("my-calls")}
              className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeTab === "my-calls"
                ? "bg-foreground text-background shadow-sm rounded-md"
                : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-md"
                }`}
            >
              MY CALLS
            </button>
            <button
              onClick={() => setActiveTab("join-calls")}
              className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeTab === "join-calls"
                ? "bg-foreground text-background shadow-sm rounded-lg"
                : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg"
                }`}
            >
              JOIN OTHER CALLS
            </button>
          </div>
        </div>
      </motion.div>

      {/* MY CALLS Content */}
      {activeTab === "my-calls" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-10"
        >
          {isLoading ? (
            <EmptyGridPlaceholder 
              count={6} 
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" 
            />
          ) : projects.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {projects.map((project, i) => (
                <ProjectCard key={project.id} project={project} index={i} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-xl text-muted-foreground mb-2">No calls created yet</p>
              <p className="text-sm text-muted-foreground/60 mb-8">Create a call to find muses for your project.</p>
              <button 
                onClick={() => {
                  if (user) {
                    // Navigate to project creation or help
                  } else {
                    setIsLoginModalOpen(true);
                  }
                }}
                className="bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200"
              >
                Create New Call
              </button>
            </div>
          )}
        </motion.div>
      )}

      {/* JOIN OTHER CALLS Content (Existing) */}
      {activeTab === "join-calls" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Featured Section */}
          <section className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Active Calls</h2>
            </div>
            <EmptyGridPlaceholder count={6} />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
              <button className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200">
                Refresh
              </button>
            </div>
          </section>

          {/* Recommended for You */}
          <section className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Recommended for You</h2>
            </div>

            {/* Collection Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
              {["Photography Projects", "Illustration Gigs", "UI/UX Challenges", "Sound Design", "Video Editing", "Copywriting"].map((title, i) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="group cursor-pointer"
                >
                  <div className="aspect-[3/2] bg-secondary/50 rounded-lg border border-border mb-3 overflow-hidden p-1.5 responsive-column-height-tall">
                    <div className="w-full h-full bg-muted/20 rounded animate-pulse" />
                  </div>
                  <h3 className="font-medium group-hover:text-primary transition-colors">{title}</h3>
                  <p className="text-sm text-muted-foreground">Active now</p>
                </motion.div>
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
              <button
                onClick={() => {
                  if (user) {
                    // Navigate to full calls view
                  } else {
                    setIsLoginModalOpen(true);
                  }
                }}
                className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200"
              >
                See all
              </button>
            </div>
          </section>

          {/* Closing Soon */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Closing Soon</h2>
            </div>
            <EmptyGridPlaceholder count={6} />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
              <button
                onClick={() => {
                  if (user) {
                    // Navigate to full calls view
                  } else {
                    setIsLoginModalOpen(true);
                  }
                }}
                className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200"
              >
                See all
              </button>
            </div>
          </section>
        </motion.div>
      )}
    </div>
  );
}
