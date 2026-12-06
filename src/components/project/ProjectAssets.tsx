import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileUp, Link as LinkIcon, Video, Trash2, Play, FolderArchive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { AssetUploadModal } from "./AssetUploadModal";
import { toast } from "sonner";
import { useParams } from "react-router-dom";
import { storagePathFromPublicUrl } from "@/lib/storage";

export interface ProjectAsset {
    id: string;
    project_id: string;
    type: 'media' | 'link';
    url: string;
    title?: string;
    thumbnail_url?: string;
    mime_type?: string;
    created_at: string;
}

export function ProjectAssets({ projectId: propProjectId }: { projectId?: string }) {
    const { id: urlId } = useParams();
    const projectId = propProjectId || urlId;
    const [assets, setAssets] = useState<ProjectAsset[]>([]);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const fetchAssets = useCallback(async () => {
        if (!projectId || projectId === "new") {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('project_assets')
                .select('*')
                .eq('project_id', projectId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setAssets(data || []);
        } catch (error) {
            console.error("Error fetching assets:", error);
            toast.error("Failed to load assets");
        } finally {
            setIsLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        fetchAssets();
    }, [fetchAssets]);

    const handleDelete = async (asset: ProjectAsset) => {
        try {
            // 1. If media, delete from storage first
            if (asset.type === 'media') {
                const paths = [asset.url, asset.thumbnail_url]
                    .filter(Boolean)
                    .map((url) => storagePathFromPublicUrl("project-assets", url as string))
                    .filter((p): p is string => !!p);
                if (paths.length > 0) {
                    await supabase.storage.from('project-assets').remove(paths);
                }
            }

            // 2. Delete from database
            const { error } = await supabase
                .from('project_assets')
                .delete()
                .eq('id', asset.id);

            if (error) throw error;

            toast.success("Asset removed");
            fetchAssets();
        } catch (error) {
            console.error("Delete error:", error);
            toast.error("Failed to delete asset");
        }
    };

    const links = assets.filter(a => a.type === 'link');
    const media = assets.filter(a => a.type === 'media');

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8 pb-12"
        >
            <section>
                <div className="flex items-center justify-between mb-8">
                    <div className="space-y-1">
                        <h2 className="text-base md:text-lg lg:text-xl font-semibold flex items-center gap-2 tracking-tight">
                            <FolderArchive className="h-5 w-5 text-primary" />
                            Project Assets
                        </h2>
                        <p className="text-sm text-muted-foreground/60 italic">Manage your project files, media, and external references.</p>
                    </div>
                    <div className="flex gap-3">
                        <Button 
                            onClick={() => setIsUploadModalOpen(true)}
                            size="sm" 
                            className="gap-2 h-10 px-6 rounded-xl shadow-lg border border-border bg-transparent text-foreground hover:bg-foreground hover:text-background transition-colors"
                            disabled={!projectId || projectId === "new"}
                        >
                            <FileUp className="h-4 w-4" />
                            Upload Assets
                        </Button>
                    </div>
                </div>

                {(!projectId || projectId === "new") ? (
                    <div className="py-20 text-center rounded-3xl border border-dashed border-border bg-foreground/[0.01]">
                        <p className="text-muted-foreground italic opacity-25">Save your project overview first to enable asset uploads.</p>
                    </div>
                ) : isLoading ? (
                    <div className="space-y-8">
                        <div className="space-y-4">
                            {[...Array(2)].map((_, i) => (
                                <div key={i} className="h-16 rounded-xl bg-foreground/[0.03] animate-pulse" />
                            ))}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className="aspect-[3/2] rounded-2xl bg-foreground/[0.03] animate-pulse" />
                            ))}
                        </div>
                    </div>
                ) : assets.length === 0 ? (
                    <div className="py-20 text-center rounded-3xl border-2 border-dashed border-border/40 bg-foreground/[0.01]">
                        <div className="max-w-xs mx-auto space-y-4">
                            <div className="w-16 h-16 rounded-2xl bg-foreground/5 flex items-center justify-center mx-auto opacity-20">
                                <FileUp className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-base font-medium opacity-40 italic">No assets yet</p>
                                <p className="text-sm text-muted-foreground/40 italic">Upload project media or add external links to get started.</p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-12">
                        {/* Links Section */}
                        {links.length > 0 && (
                            <div className="space-y-4">
                                <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">External Links</h3>
                                <div className="flex flex-col gap-2">
                                    <AnimatePresence>
                                        {links.map((link) => (
                                            <motion.div
                                                key={link.id}
                                                layout
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -10 }}
                                                className="group flex items-center gap-3 py-3 px-4 rounded-xl border border-foreground/5 bg-foreground/[0.02] hover:bg-foreground/[0.08] transition-all cursor-pointer"
                                                onClick={() => window.open(link.url, '_blank')}
                                            >
                                                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 shrink-0">
                                                    <LinkIcon className="h-4 w-4" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-base font-medium truncate text-foreground">{link.title}</p>
                                                    <p className="text-[10px] text-muted-foreground truncate italic opacity-60">{link.url}</p>
                                                </div>
                                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                                                    <button 
                                                        onClick={() => handleDelete(link)}
                                                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400/60 hover:text-red-400 transition-colors"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            </div>
                        )}

                        {(links.length > 0 && media.length > 0) && (
                            <div className="h-px w-full" />
                        )}

                        {/* Media Section with Vertical Divider */}
                        {media.length > 0 && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 relative">
                                {/* Vertical Divider - Removed but space kept via gap */}
                                <div className="hidden lg:block absolute left-1/2 top-8 bottom-0 w-px -translate-x-1/2" />

                                {/* Images Column */}
                                <div className="lg:pr-12 space-y-6">
                                    <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Images</h3>
                                    {media.filter(a => !a.mime_type?.startsWith('video/')).length === 0 ? (
                                        <div className="py-14 text-center rounded-2xl border border-dashed border-border/20 bg-foreground/[0.01]">
                                            <p className="text-xs text-muted-foreground/30 italic">No images uploaded</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-4 sm:gap-6">
                                            <AnimatePresence>
                                                {media.filter(a => !a.mime_type?.startsWith('video/')).map((asset) => (
                                                    <motion.div
                                                        key={asset.id}
                                                        layout
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        exit={{ opacity: 0, scale: 0.95 }}
                                                        className="group relative flex flex-col rounded-2xl border border-foreground/10 bg-foreground/[0.02] hover:bg-foreground/[0.05] transition-all overflow-hidden aspect-[3/2] cursor-pointer"
                                                        onClick={() => window.open(asset.url, '_blank')}
                                                    >
                                                        <div className="w-full h-full relative">
                                                            <img 
                                                                src={asset.url} 
                                                                alt={asset.title || "Project Image"} 
                                                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                                                            />
                                                        </div>
                                                        <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                                                            <button 
                                                                onClick={() => handleDelete(asset)}
                                                                className="p-2 rounded-lg bg-red-500/80 hover:bg-red-500 text-white transition-colors"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </div>
                                                    </motion.div>
                                                ))}
                                            </AnimatePresence>
                                        </div>
                                    )}
                                </div>

                                {/* Videos Column */}
                                <div className="lg:pl-12 space-y-6 mt-12 lg:mt-0">
                                    <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Videos</h3>
                                    {media.filter(a => a.mime_type?.startsWith('video/')).length === 0 ? (
                                        <div className="py-14 text-center rounded-2xl border border-dashed border-border/20 bg-foreground/[0.01]">
                                            <p className="text-xs text-muted-foreground/30 italic">No videos uploaded</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-4 sm:gap-6">
                                            <AnimatePresence>
                                                {media.filter(a => a.mime_type?.startsWith('video/')).map((asset) => (
                                                    <motion.div
                                                        key={asset.id}
                                                        layout
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        exit={{ opacity: 0, scale: 0.95 }}
                                                        className="group relative flex flex-col rounded-2xl border border-foreground/10 bg-foreground/[0.02] hover:bg-foreground/[0.05] transition-all overflow-hidden aspect-[3/2] cursor-pointer"
                                                        onClick={() => window.open(asset.url, '_blank')}
                                                    >
                                                        <div className="w-full h-full relative">
                                                            {asset.thumbnail_url ? (
                                                                <img 
                                                                    src={asset.thumbnail_url} 
                                                                    alt={asset.title || "Video Preview"} 
                                                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                                                />
                                                            ) : (
                                                                <div className="w-full h-full bg-purple-500/5 flex items-center justify-center">
                                                                    <Video className="h-8 w-8 text-purple-400/40" />
                                                                </div>
                                                            )}
                                                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
                                                                <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 group-hover:scale-110 transition-transform">
                                                                    <Play className="h-4 w-4 text-white fill-white" />
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                                                            <button 
                                                                onClick={() => handleDelete(asset)}
                                                                className="p-1.5 rounded-lg bg-red-500/80 hover:bg-red-500 text-white transition-colors"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </div>
                                                    </motion.div>
                                                ))}
                                            </AnimatePresence>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </section>

            {projectId && (
                <AssetUploadModal 
                    isOpen={isUploadModalOpen} 
                    onClose={() => setIsUploadModalOpen(false)} 
                    projectId={projectId}
                    onUploadComplete={fetchAssets}
                />
            )}
        </motion.div>
    );
}
