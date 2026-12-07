import { useState, useEffect, useRef } from "react";
import { useLatestCallback } from "@/hooks/useLatestCallback";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { ChevronLeft, FileText, Download, Users, Box } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Tables } from "@/integrations/supabase/types";
import type { Requirement } from "@/lib/projects";
import { previewKey, readPreview } from "@/lib/preview";

type ProjectView = Omit<Tables<"projects">, "crew_requirements" | "resource_requirements"> & {
    crew_requirements: Requirement[] | null;
    resource_requirements: Requirement[] | null;
};

export default function PublicProjectView() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [project, setProject] = useState<ProjectView | null>(null);
    const [assets, setAssets] = useState<Tables<"project_assets">[]>([]);
    const [loading, setLoading] = useState(true);
    const isOwnerRef = useRef(false);

    const loadProject = async () => {
        setLoading(true);
        try {
            const { data: projectData, error: pErr } = await supabase
                .from('projects')
                .select('*')
                .eq('id', id)
                .maybeSingle();

            if (pErr) throw pErr;
            if (!projectData) {
                navigate("/404");
                return;
            }

            // Only the owner sees their own unsaved editor changes (src/lib/preview.ts).
            const { data: { session } } = await supabase.auth.getSession();
            isOwnerRef.current = session?.user.id === projectData.user_id;
            const preview = isOwnerRef.current ? readPreview(projectData.id) : null;
            setProject({ ...(projectData as unknown as ProjectView), ...(preview ?? {}) });

            const { data: assetsData, error: aErr } = await supabase
                .from('project_assets')
                .select('*')
                .eq('project_id', id)
                .order('created_at', { ascending: true });

            if (aErr) throw aErr;
            if (assetsData) setAssets(assetsData);

        } catch (error) {
            console.error("Error loading project:", error);
            navigate("/404"); // bad or inaccessible id: show not-found instead of a blank page
        } finally {
            setLoading(false);
        }
    };

    const loadProjectLatest = useLatestCallback(loadProject);
    useEffect(() => {
        if (!id) return;
        loadProjectLatest();

        // Owner only: follow unsaved changes from the editor tab in real time.
        const handleStorage = (e: StorageEvent) => {
            if (e.key !== previewKey(id) || !isOwnerRef.current) return;
            const fields = readPreview(id, e.newValue);
            if (fields) setProject((prev) => (prev ? { ...prev, ...fields } : prev));
        };

        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [id, loadProjectLatest]);

    if (loading) {
        return <div className="p-10 text-center text-muted-foreground animate-pulse mt-20">Loading project...</div>;
    }

    if (!project) return null;

    const crewReqs = Array.isArray(project.crew_requirements) ? project.crew_requirements : [];
    const resourceReqs = Array.isArray(project.resource_requirements) ? project.resource_requirements : [];

    const getStatusLabel = (status: string) => {
        switch (status) {
            case "planning": return "Planning";
            case "ongoing": return "On-going";
            case "out_for_call": return "Out for call";
            case "completed": return "Completed";
            default: return "";
        }
    };

    return (
        <div className="p-6 md:p-10 pb-24 max-w-[1000px] mx-auto min-h-screen pt-24">
            {/* Nav */}
            <div className="mb-12">
                <Button variant="ghost" size="sm" onClick={() => window.close()} className="text-muted-foreground hover:text-foreground pl-0">
                    <ChevronLeft className="h-4 w-4 mr-1" /> Back
                </Button>
            </div>

            {/* Project Banner */}
            {project.banner_url && (
                <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-[920px] mx-auto h-32 md:h-40 lg:h-48 rounded-none overflow-hidden mb-12 relative">
                    <img src={project.banner_url} alt="Project Banner" className="w-full h-full object-cover" />
                </motion.div>
            )}

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-16">
                
                {/* 1. Overview Section */}
                <section className="space-y-8">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            {project.status && (
                                <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-foreground/5 border border-foreground/10 rounded-md text-muted-foreground">
                                    {getStatusLabel(project.status)}
                                </span>
                            )}
                        </div>
                        <h1 className="text-4xl md:text-5xl lg:text-7xl font-bold tracking-tight text-foreground">{project.title}</h1>
                        {project.brief && (
                            <div className="space-y-3">
                                <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Brief</h3>
                                <p className="text-xl md:text-2xl text-muted-foreground font-light italic max-w-3xl">"{project.brief}"</p>
                            </div>
                        )}
                    </div>

                    {project.description && project.description !== "<p></p>" && (
                        <div className="space-y-3 mt-8">
                            <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Description</h3>
                            <div className="prose dark:prose-invert max-w-none text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: project.description }} />
                        </div>
                    )}

                    {(project.primary_medium || project.secondary_medium) && (
                        <div className="flex flex-wrap gap-2 mt-8">
                            {project.primary_medium && (
                                <div className="flex items-center justify-center py-1.5 px-4 rounded-full bg-foreground text-background text-[10px] font-bold uppercase tracking-widest shadow-lg shadow-foreground/10 leading-none">
                                    {project.primary_medium.split('_').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                                </div>
                            )}
                            {project.secondary_medium && (() => {
                                let mediums: string[] = [];
                                if (Array.isArray(project.secondary_medium)) {
                                    mediums = project.secondary_medium;
                                } else if (typeof project.secondary_medium === 'string') {
                                    // Handle stringified JSON or Postgres array format
                                    const cleaned = project.secondary_medium.trim();
                                    if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
                                        try { mediums = JSON.parse(cleaned); } catch { mediums = [cleaned]; }
                                    } else if (cleaned.startsWith('{') && cleaned.endsWith('}')) {
                                        mediums = cleaned.slice(1, -1).split(',').map(s => s.trim().replace(/^"|"$/g, ''));
                                    } else {
                                        mediums = [cleaned];
                                    }
                                }

                                return mediums.map((m: string) => (
                                    <div key={m} className="flex items-center justify-center py-1.5 px-4 rounded-full bg-transparent border border-foreground/40 text-foreground text-[10px] font-medium uppercase tracking-widest hover:border-white transition-colors leading-none">
                                        {m.split('_').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                                    </div>
                                ));
                            })()}
                        </div>
                    )}
                </section>

                <hr className="border-border/20" />

                {/* 2. Crew Section */}
                <section className="space-y-8">
                    <h2 className="text-2xl md:text-3xl font-light tracking-widest uppercase">Crew & Resources</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 mt-8">
                        {/* Crew Roles */}
                        <div className="flex flex-col gap-6 rounded-2xl border-2 border-border/60 bg-background p-6 md:p-8 shadow-xl shadow-blue-500/5">
                            {/* Required */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                    <Users className="h-4 w-4 text-muted-foreground/50" />
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/50">Crew Roles Needed</h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {crewReqs.filter((r: Requirement) => !r.done).length > 0 ? (
                                        crewReqs.filter((r: Requirement) => !r.done).map((req: Requirement, i: number) => (
                                            <div key={i} className="py-1.5 px-3 rounded-full bg-foreground/5 border border-foreground/10 text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
                                                {req.text}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-muted-foreground/30 italic py-2">No specific crew roles required.</p>
                                    )}
                                </div>
                            </div>
                            
                            {/* Onboarded */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                    <Users className="h-4 w-4 text-blue-400" />
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/50">Crew Onboarded</h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {crewReqs.filter((r: Requirement) => r.done).length > 0 ? (
                                        crewReqs.filter((r: Requirement) => r.done).map((req: Requirement, i: number) => (
                                            <div key={i} className="py-1.5 px-3 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-100 text-[10px] font-medium uppercase tracking-wider">
                                                {req.text}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-muted-foreground/30 italic py-2">No roles onboarded yet.</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Resources */}
                        <div className="flex flex-col gap-6 rounded-2xl border-2 border-border/60 bg-background p-6 md:p-8 shadow-xl shadow-purple-500/5">
                            {/* Required */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                    <Box className="h-4 w-4 text-muted-foreground/50" />
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/50">Resources Needed</h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {resourceReqs.filter((r: Requirement) => !r.done).length > 0 ? (
                                        resourceReqs.filter((r: Requirement) => !r.done).map((req: Requirement, i: number) => (
                                            <div key={i} className="py-1.5 px-3 rounded-full bg-foreground/5 border border-foreground/10 text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
                                                {req.text}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-muted-foreground/30 italic py-2">No required resources specified.</p>
                                    )}
                                </div>
                            </div>
                            
                            {/* Available */}
                            <div className="flex flex-col gap-4">
                                <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                    <Box className="h-4 w-4 text-purple-400" />
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/50">Resources Available</h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {resourceReqs.filter((r: Requirement) => r.done).length > 0 ? (
                                        resourceReqs.filter((r: Requirement) => r.done).map((req: Requirement, i: number) => (
                                            <div key={i} className="py-1.5 px-3 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-100 text-[10px] font-medium uppercase tracking-wider">
                                                {req.text}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-muted-foreground/30 italic py-2">No required resources available yet.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <hr className="border-border/20" />

                {/* 3. Assets Section */}
                <section className="space-y-8">
                    <h2 className="text-2xl md:text-3xl font-light tracking-widest uppercase mb-8">Project Assets</h2>
                    {assets.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {assets.map((asset) => {
                                const isImage = asset.mime_type?.startsWith("image/");
                                const isVideo = asset.mime_type?.startsWith("video/");
                                const isLink = asset.type === "link";
                                return (
                                <div key={asset.id} className="group relative aspect-square bg-background rounded-xl border border-border/50 overflow-hidden">
                                     {isImage ? (
                                         <img src={asset.url} alt={asset.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                     ) : isVideo ? (
                                         <video src={asset.thumbnail_url || asset.url} className="w-full h-full object-cover" />
                                     ) : isLink ? (
                                         <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-secondary/30 text-blue-400">
                                             <FileText className="h-8 w-8 mb-3" />
                                             <span className="text-[10px] text-center truncate w-full px-2 text-foreground/80">{asset.title}</span>
                                         </div>
                                     ) : (
                                         <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-secondary/30">
                                             <FileText className="h-8 w-8 text-muted-foreground mb-3" />
                                             <span className="text-[10px] text-center text-muted-foreground truncate w-full px-2">{asset.title || "File"}</span>
                                         </div>
                                     )}
                                     
                                     {/* Hover Overlay */}
                                     <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-4 backdrop-blur-sm">
                                         <a 
                                            href={asset.url} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="h-10 w-10 bg-foreground/10 rounded-full flex items-center justify-center hover:bg-foreground hover:text-background transition-colors"
                                         >
                                             <Download className="h-4 w-4" />
                                         </a>
                                         <span className="text-[10px] text-foreground/80 mt-3 truncate w-full text-center font-medium px-2">{asset.title}</span>
                                     </div>
                                </div>
                            )})}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground italic">No assets uploaded for this project.</p>
                    )}
                </section>
                
            </motion.div>
        </div>
    );
}
