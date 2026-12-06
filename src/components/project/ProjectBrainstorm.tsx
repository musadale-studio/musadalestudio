import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RichTextEditor } from "@/components/shared/RichTextEditor";
import { CheckSquare, Square, Trash2, Plus, Image, X, Lightbulb, Loader2, Users, Box } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import type { Requirement, ChecklistItem, MoodImage } from "@/lib/projects";
import { uploadToBucket } from "@/lib/storage";

interface ProjectBrainstormProps {
    notes: string;
    setNotes: React.Dispatch<React.SetStateAction<string>>;
    checklistItems: ChecklistItem[];
    setChecklistItems: React.Dispatch<React.SetStateAction<ChecklistItem[]>>;
    moodImages: MoodImage[];
    setMoodImages: React.Dispatch<React.SetStateAction<MoodImage[]>>;
    crewRequirements: Requirement[];
    setCrewRequirements: React.Dispatch<React.SetStateAction<Requirement[]>>;
    resourceRequirements: Requirement[];
    setResourceRequirements: React.Dispatch<React.SetStateAction<Requirement[]>>;
}

export function ProjectBrainstorm({
    notes,
    setNotes,
    checklistItems,
    setChecklistItems,
    moodImages,
    setMoodImages,
    crewRequirements,
    setCrewRequirements,
    resourceRequirements,
    setResourceRequirements
}: ProjectBrainstormProps) {
    const [newItemText, setNewItemText] = useState("");
    const [newCrewReq, setNewCrewReq] = useState("");
    const [newResReq, setNewResReq] = useState("");
    const [lightImage, setLightImage] = useState<MoodImage | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploadingImages, setIsUploadingImages] = useState(false);
    const { user } = useApp();

    const toggleItem = (id: number) => {
        setChecklistItems(prev =>
            prev.map(item => item.id === id ? { ...item, done: !item.done } : item)
        );
    };

    const deleteItem = (id: number) => {
        setChecklistItems(prev => prev.filter(item => item.id !== id));
    };

    const addItem = () => {
        const text = newItemText.trim();
        if (!text) return;
        // Use timestamp for unique numeric ID
        setChecklistItems(prev => [...prev, { id: Date.now(), text, done: false }]);
        setNewItemText("");
    };

    const addRequirement = (type: 'crew' | 'resource') => {
        const text = type === 'crew' ? newCrewReq : newResReq;
        if (!text.trim()) return;

        const newReq = { id: Math.random().toString(36).substr(2, 9), text: text.trim() };
        if (type === 'crew') {
            setCrewRequirements(prev => [...prev, newReq]);
            setNewCrewReq("");
        } else {
            setResourceRequirements(prev => [...prev, newReq]);
            setNewResReq("");
        }
    };

    const removeRequirement = (type: 'crew' | 'resource', id: string) => {
        if (type === 'crew') {
            setCrewRequirements(prev => prev.filter(r => r.id !== id));
        } else {
            setResourceRequirements(prev => prev.filter(r => r.id !== id));
        }
    };

    const toggleRequirement = (type: 'crew' | 'resource', id: string) => {
        if (type === 'crew') {
            setCrewRequirements(prev => prev.map(r => r.id === id ? { ...r, done: !r.done } : r));
        } else {
            setResourceRequirements(prev => prev.map(r => r.id === id ? { ...r, done: !r.done } : r));
        }
    };

    // Moodboard images go to storage; only their URLs are kept in project state.
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        if (fileInputRef.current) fileInputRef.current.value = "";
        if (files.length === 0) return;
        if (!user) {
            toast.error("Please sign in to upload images");
            return;
        }

        setIsUploadingImages(true);
        try {
            const uploaded = await Promise.all(
                files.map(async (file, index) => {
                    const { publicUrl } = await uploadToBucket("project-assets", `moodboard/${user.id}`, file);
                    return { id: Date.now() + index, src: publicUrl, name: file.name };
                }),
            );
            setMoodImages(prev => [...prev, ...uploaded]);
        } catch (error) {
            toast.error("Image upload failed", { description: (error as Error).message });
        } finally {
            setIsUploadingImages(false);
        }
    };

    const removeImage = (id: number) => {
        setMoodImages(prev => prev.filter(img => img.id !== id));
        if (lightImage?.id === id) setLightImage(null);
    };

    const doneCount = checklistItems.filter(i => i.done).length;
    const totalCount = checklistItems.length;
    const progressPercent = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

    return (
        <>
            {/* Lightbox overlay */}
            <AnimatePresence>
                {lightImage && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setLightImage(null)}
                        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-sm cursor-zoom-out"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="relative max-w-[90vw] max-h-[90vh]"
                            onClick={e => e.stopPropagation()}
                        >
                            <img
                                src={lightImage.src}
                                alt={lightImage.name}
                                className="max-w-[90vw] max-h-[90vh] rounded-xl object-contain shadow-2xl"
                            />
                            <button
                                onClick={() => setLightImage(null)}
                                className="absolute top-3 right-3 bg-black/60 hover:bg-black/80 rounded-full p-1.5 transition-colors"
                            >
                                <X className="h-4 w-4 text-white" />
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 pb-12"
            >
                {/* Header */}
                <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="h-5 w-5 text-yellow-400" />
                    <h2 className="text-base md:text-lg font-semibold tracking-wide">Brainstorm Board</h2>
                </div>

                {/* Bento Grid — flexible and scalable */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-min">

                    {/* Notes — large, responsive span */}
                    <div
                        className="md:col-span-2 flex flex-col rounded-2xl border-2 border-border/60 bg-background overflow-hidden min-h-[400px]"
                        style={{
                            backgroundImage: [
                                "linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px)",
                                "linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)",
                            ].join(", "),
                            backgroundSize: "24px 24px",
                        }}
                    >
                        <div className="p-4 border-b border-foreground/5 bg-foreground/[0.02] flex items-center justify-between">
                            <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Notes & Research</span>
                            <span className="text-[10px] text-muted-foreground/30 italic">Autosaved</span>
                        </div>
                        <RichTextEditor
                            value={notes}
                            onChange={setNotes}
                            placeholder="Start brainstorming your project's journey...."
                            seamless
                        />
                    </div>

                    {/* Checklist */}
                    <div className="flex flex-col gap-3 rounded-2xl border-2 border-border/60 bg-background p-5 h-full">
                        <div className="flex items-center justify-between">
                            <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Checklist</span>
                            <span className="text-xs text-muted-foreground">{doneCount}/{totalCount}</span>
                        </div>

                        <div className="h-1 w-full rounded-full bg-foreground/5 overflow-hidden">
                            <div
                                className="h-full rounded-full bg-primary transition-all duration-500"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        <div className="flex flex-col gap-1 flex-1 overflow-y-auto pr-1 custom-scrollbar">
                            {checklistItems.length === 0 ? (
                                <div className="flex items-center gap-2 py-1.5 px-2 text-muted-foreground/30 italic pointer-events-none select-none">
                                    <Square className="h-4 w-4" />
                                    <span className="text-sm">Get your first task done....</span>
                                </div>
                            ) : (
                                checklistItems.map(item => (
                                    <div
                                        key={item.id}
                                        className="group flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-foreground/5 transition-colors"
                                    >
                                        <button
                                            onClick={() => toggleItem(item.id)}
                                            className="shrink-0 text-muted-foreground hover:text-primary transition-colors"
                                        >
                                            {item.done
                                                ? <CheckSquare className="h-4 w-4 text-primary" />
                                                : <Square className="h-4 w-4" />
                                            }
                                        </button>
                                        <span className={`flex-1 text-sm ${item.done ? "line-through text-muted-foreground/40" : "text-foreground"}`}>
                                            {item.text}
                                        </span>
                                        <button
                                            onClick={() => deleteItem(item.id)}
                                            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-border/20">
                            <input
                                type="text"
                                value={newItemText}
                                onChange={e => setNewItemText(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && addItem()}
                                placeholder="Get your first task done...."
                                className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground/30 outline-none"
                            />
                            <button
                                onClick={addItem}
                                className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Moodboard */}
                    <div className="flex flex-col gap-3 rounded-2xl border-2 border-border/60 bg-background p-5 h-fit min-h-[260px] shadow-xl shadow-foreground/5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Moodboard</span>
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                            >
                                {isUploadingImages ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                                Add
                            </button>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={handleImageUpload}
                        />

                        {moodImages.length === 0 ? (
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="flex flex-col items-center justify-center gap-2 min-h-[120px] flex-1 rounded-xl border border-dashed border-border/40 text-muted-foreground/40 hover:border-primary/50 hover:text-muted-foreground transition-all"
                            >
                                <Image className="h-6 w-6" />
                                <span className="text-xs">{isUploadingImages ? "Uploading..." : "Upload images"}</span>
                            </button>
                        ) : (
                            <div className="grid grid-cols-3 gap-2 max-h-[250px] overflow-y-auto pr-1 custom-scrollbar">
                                {moodImages.map(img => (
                                    <div
                                        key={img.id}
                                        className="relative group aspect-square rounded-lg overflow-hidden border border-border/20 cursor-zoom-in"
                                        onClick={() => setLightImage(img)}
                                    >
                                        <img
                                            src={img.src}
                                            alt={img.name}
                                            className="w-full h-full object-cover"
                                        />
                                        <button
                                            onClick={e => { e.stopPropagation(); removeImage(img.id); }}
                                            className="absolute top-1 right-1 bg-black/70 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X className="h-3 w-3 text-white" />
                                        </button>
                                    </div>
                                ))}
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="aspect-square rounded-lg border border-dashed border-border/40 flex items-center justify-center text-muted-foreground/40 hover:border-primary/50 hover:text-muted-foreground transition-all"
                                >
                                    <Plus className="h-4 w-4" />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Crew Requirements */}
                    <div className="flex flex-col gap-3 rounded-2xl border-2 border-border/60 bg-background p-5 h-fit min-h-[260px] shadow-lg shadow-blue-500/5">
                        <div className="flex items-center gap-2">
                            <Users className="h-3.5 w-3.5 text-blue-400" />
                            <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Crew Requirements</span>
                        </div>

                        <div className="flex flex-col gap-1 min-h-[80px] flex-1 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                            {crewRequirements.length === 0 ? (
                                <p className="text-[10px] text-muted-foreground/30 italic py-4">No specific crew roles defined yet...</p>
                            ) : (
                                crewRequirements.map(req => (
                                    <motion.div
                                        layout
                                        initial={{ opacity: 0, x: -5 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        key={req.id}
                                        className="group flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-foreground/5 transition-colors"
                                    >
                                        <button onClick={() => toggleRequirement('crew', req.id)} className="shrink-0 text-muted-foreground hover:text-primary transition-colors">
                                            {req.done ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4" />}
                                        </button>
                                        <span className={`flex-1 text-sm ${req.done ? "line-through text-muted-foreground/40" : "text-foreground"}`}>
                                            {req.text}
                                        </span>
                                        <button
                                            onClick={() => removeRequirement('crew', req.id)}
                                            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    </motion.div>
                                ))
                            )}
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-border/20">
                            <input
                                type="text"
                                value={newCrewReq}
                                onChange={e => setNewCrewReq(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && addRequirement('crew')}
                                placeholder="Add role (e.g artist, singer, photographer, etc....)"
                                className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground/30 outline-none"
                            />
                            <button
                                onClick={() => addRequirement('crew')}
                                className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {/* Resource Requirements */}
                    <div className="flex flex-col gap-3 rounded-2xl border-2 border-border/60 bg-background p-5 h-fit min-h-[260px] shadow-lg shadow-purple-500/5">
                        <div className="flex items-center gap-2">
                            <Box className="h-3.5 w-3.5 text-purple-400" />
                            <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Resource Requirements</span>
                        </div>

                        <div className="flex flex-col gap-1 min-h-[80px] flex-1 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                            {resourceRequirements.length === 0 ? (
                                <p className="text-[10px] text-muted-foreground/30 italic py-4">No resource needs listed yet...</p>
                            ) : (
                                resourceRequirements.map(req => (
                                    <motion.div
                                        layout
                                        initial={{ opacity: 0, x: -5 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        key={req.id}
                                        className="group flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-foreground/5 transition-colors"
                                    >
                                        <button onClick={() => toggleRequirement('resource', req.id)} className="shrink-0 text-muted-foreground hover:text-primary transition-colors">
                                            {req.done ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4" />}
                                        </button>
                                        <span className={`flex-1 text-sm ${req.done ? "line-through text-muted-foreground/40" : "text-foreground"}`}>
                                            {req.text}
                                        </span>
                                        <button
                                            onClick={() => removeRequirement('resource', req.id)}
                                            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    </motion.div>
                                ))
                            )}
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-border/20">
                            <input
                                type="text"
                                value={newResReq}
                                onChange={e => setNewResReq(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && addRequirement('resource')}
                                placeholder="Add resource (e.g. script, camera, etc.....)"
                                className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground/30 outline-none"
                            />
                            <button
                                onClick={() => addRequirement('resource')}
                                className="text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                </div>
            </motion.div>
        </>
    );
}
