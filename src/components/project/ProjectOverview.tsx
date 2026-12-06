import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { RichTextEditor } from "@/components/shared/RichTextEditor";
import { Image, X, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { ImageCropModal } from "./ImageCropModal";
import { useApp } from "@/contexts/AppContext";
import { MEDIUM_OPTIONS, type ProjectStatus } from "@/lib/projects";
import { readFileAsDataUrl, uploadToBucket } from "@/lib/storage";

interface ProjectOverviewProps {
    title: string;
    onTitleChange: (title: string) => void;
    brief: string;
    onBriefChange: (brief: string) => void;
    description: string;
    onDescriptionChange: (description: string) => void;
    status: ProjectStatus;
    onStatusChange: (status: ProjectStatus) => void;
    thumbnail: string;
    onThumbnailChange: (thumbnail: string) => void;
    banner: string;
    onBannerChange: (banner: string) => void;
    primaryMedium: string;
    onPrimaryMediumChange: (medium: string) => void;
    secondaryMedium: string[];
    onSecondaryMediumChange: (mediums: string[]) => void;
}

export function ProjectOverview({
    title, onTitleChange,
    brief, onBriefChange,
    description, onDescriptionChange,
    status, onStatusChange,
    thumbnail, onThumbnailChange,
    banner, onBannerChange,
    primaryMedium, onPrimaryMediumChange,
    secondaryMedium, onSecondaryMediumChange
}: ProjectOverviewProps) {
    const { user } = useApp();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const bannerInputRef = useRef<HTMLInputElement>(null);
    const bannerContainerRef = useRef<HTMLDivElement>(null);

    const [cropModalOpen, setCropModalOpen] = useState(false);
    const [bannerImageToCrop, setBannerImageToCrop] = useState("");
    const [bannerAspect, setBannerAspect] = useState(920 / 192);

    const [thumbCropModalOpen, setThumbCropModalOpen] = useState(false);
    const [thumbImageToCrop, setThumbImageToCrop] = useState("");
    const thumbAspect = 1.5; // project cards are 3:2

    /** Uploads a cropped image to storage and returns its public URL (throws on failure). */
    const uploadCroppedImage = async (blob: Blob, kind: "banners" | "thumbnails") => {
        if (!user) throw new Error("Not authenticated");
        try {
            const { publicUrl } = await uploadToBucket("project-assets", `${kind}/${user.id}`, blob);
            return publicUrl;
        } catch (error) {
            toast.error("Image upload failed", { description: (error as Error).message });
            throw error;
        }
    };

    const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        readFileAsDataUrl(file).then((src) => {
            setThumbImageToCrop(src);
            setThumbCropModalOpen(true);
        });

        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (bannerContainerRef.current) {
            const width = bannerContainerRef.current.clientWidth;
            const height = bannerContainerRef.current.clientHeight;
            if (width && height) {
                setBannerAspect(width / height);
            }
        }

        readFileAsDataUrl(file).then((src) => {
            setBannerImageToCrop(src);
            setCropModalOpen(true);
        });

        if (bannerInputRef.current) bannerInputRef.current.value = '';
    };

    // Calculate current word count strictly (ignoring punctuation and spaces)
    const currentWordCount = brief.trim().split(/[\s\W]+/).filter(Boolean).length;

    const handleBriefChange = (newText: string) => {
        const wordCount = newText.trim().split(/[\s\W]+/).filter(Boolean).length;
        // Allow input if it's under the limit, or if the user is deleting characters to fix it
        if (wordCount <= 25 || newText.length < brief.length) {
            onBriefChange(newText);
        } else {
            // Optional: Provide a gentle toast if they hit the hard limit rapidly
            // toast.error("Maximum 25 words allowed for the brief.", { id: "brief-limit" });
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-12"
        >
            {/* Project Banner Container */}
            <div className="col-span-1 lg:col-span-2">
                <section className="flex flex-col space-y-4">
                    <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold flex items-center justify-center lg:justify-start w-full max-w-[920px] mx-auto">
                        Project Banner
                    </h3>

                    <div ref={bannerContainerRef} className="flex flex-col gap-3 rounded-none border-2 border-border/60 bg-background w-full max-w-[920px] mx-auto h-32 md:h-40 lg:h-48 relative overflow-hidden group">
                        <input
                            ref={bannerInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleBannerUpload}
                        />

                        {!banner ? (
                            <button
                                onClick={() => bannerInputRef.current?.click()}
                                className="flex flex-col items-center justify-center gap-3 flex-1 rounded-xl border border-dashed border-border/40 text-muted-foreground/40 hover:border-primary/50 hover:text-muted-foreground transition-all h-full"
                            >
                                <Image className="h-8 w-8" />
                                <span className="text-sm font-light italic text-center px-6">You can optionally include a banner for your project. Give it a try!</span>
                            </button>
                        ) : (
                            <div className="absolute inset-0 w-full h-full">
                                <div className="relative w-full h-full">
                                    <img
                                        src={banner}
                                        alt="Project Banner"
                                        className="w-full h-full object-cover"
                                    />
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onBannerChange(""); }}
                                        className="absolute top-3 right-3 bg-black/70 hover:bg-black rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                                    >
                                        <X className="h-4 w-4 text-white" />
                                    </button>
                                    <button
                                        onClick={() => bannerInputRef.current?.click()}
                                        className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity text-white text-sm font-medium"
                                    >
                                        Click to replace
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            <div className="space-y-12">
                {/* Project Title */}
                <section>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => onTitleChange(e.target.value)}
                        className="text-4xl md:text-5xl lg:text-6xl font-bold bg-transparent border-none focus:outline-none focus:ring-0 p-0 w-full placeholder:text-muted-foreground/30"
                        placeholder="ENTER PROJECT TITLE"
                    />
                </section>

                {/* Project Brief */}
                <section className="relative group">
                    <textarea
                        value={brief}
                        onChange={(e) => handleBriefChange(e.target.value)}
                        rows={2}
                        className="text-xl md:text-2xl text-muted-foreground font-light bg-transparent border-none focus:outline-none focus:ring-0 p-0 w-full resize-none placeholder:text-muted-foreground/20 italic"
                        placeholder="A brief odyssey in 20-25 words..."
                    />
                    <div className={`absolute bottom-0 right-0 text-[10px] font-medium tracking-widest transition-opacity ${currentWordCount >= 25 ? 'text-red-400 opacity-100' : 'text-muted-foreground/30 opacity-0 group-hover:opacity-100'}`}>
                        {currentWordCount} / 25 WORDS
                    </div>
                </section>

                <section className="space-y-4">
                    <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Description</h3>
                    <RichTextEditor
                        value={description}
                        onChange={onDescriptionChange}
                        placeholder="Project description in detail for people to discover it's vision....."
                    />
                </section>

                {/* Project Mediums */}
                <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Primary Medium</h3>
                        <div className="relative group">
                            <select
                                value={primaryMedium}
                                onChange={(e) => onPrimaryMediumChange(e.target.value)}
                                className="w-full bg-background border-2 border-border/60 rounded-2xl p-4 text-sm focus:outline-none focus:border-foreground/20 transition-all appearance-none cursor-pointer text-muted-foreground hover:text-foreground"
                            >
                                <option value="" disabled className="bg-background">Select Primary Medium</option>
                                {MEDIUM_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value} className="bg-background">{opt.label}</option>
                                ))}
                            </select>
                            <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground/30 group-hover:text-foreground transition-colors">
                                <ChevronDown className="h-4 w-4" />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Secondary Medium (Multiple)</h3>
                        <div className="space-y-4">
                            <div className="relative group">
                                <select
                                    value=""
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val && !secondaryMedium.includes(val)) {
                                            onSecondaryMediumChange([...secondaryMedium, val]);
                                        }
                                    }}
                                    className="w-full bg-background border-2 border-border/60 rounded-2xl p-4 text-sm focus:outline-none focus:border-foreground/20 transition-all appearance-none cursor-pointer text-muted-foreground hover:text-foreground"
                                >
                                    <option value="" disabled className="bg-background">Add Secondary Medium...</option>
                                    {MEDIUM_OPTIONS.map(opt => (
                                        <option 
                                            key={opt.value} 
                                            value={opt.value} 
                                            className="bg-background"
                                            disabled={secondaryMedium.includes(opt.value)}
                                        >
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground/30 group-hover:text-foreground transition-colors">
                                    <ChevronDown className="h-4 w-4" />
                                </div>
                            </div>

                            {secondaryMedium.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {secondaryMedium.map(val => {
                                        const label = MEDIUM_OPTIONS.find(opt => opt.value === val)?.label || val;
                                        return (
                                            <div 
                                                key={val}
                                                className="flex items-center justify-center gap-2 px-3 py-1.5 bg-foreground/5 border border-foreground/10 rounded-full text-[10px] font-medium uppercase tracking-wider text-muted-foreground group/badge hover:border-foreground/20 transition-all leading-none"
                                            >
                                                {label}
                                                <button
                                                    onClick={() => onSecondaryMediumChange(secondaryMedium.filter(m => m !== val))}
                                                    className="hover:text-red-400 transition-colors"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>

            {/* Sidebar / Extra Details */}
            <div className="space-y-10 lg:pl-10 lg:border-l border-border/30">
                {/* Project Status */}
                <section className="space-y-4 shrink-0">
                    <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Project Status</h3>
                    <div className="space-y-3">
                        <button
                            onClick={() => onStatusChange("planning")}
                            className={`flex items-center gap-3 w-full p-3 rounded-lg border transition-all ${status === "planning" ? "bg-foreground/5 border-foreground/20" : "border-transparent opacity-50 hover:opacity-100"}`}
                        >
                            <div className="w-3 h-3 rounded-full border-2 border-yellow-400 bg-transparent shadow-[0_0_8px_rgba(250,204,21,0.5)]" />
                            <span className="text-sm font-medium">Planning</span>
                        </button>
                        <button
                            onClick={() => onStatusChange("ongoing")}
                            className={`flex items-center gap-3 w-full p-3 rounded-lg border transition-all ${status === "ongoing" ? "bg-foreground/5 border-foreground/20" : "border-transparent opacity-50 hover:opacity-100"}`}
                        >
                            <div className="w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]" />
                            <span className="text-sm font-medium">On-going</span>
                        </button>
                        <button
                            onClick={() => onStatusChange("out_for_call")}
                            className={`flex items-center gap-3 w-full p-3 rounded-lg border transition-all ${status === "out_for_call" ? "bg-foreground/5 border-foreground/20" : "border-transparent opacity-50 hover:opacity-100"}`}
                        >
                            <div className="w-3 h-3 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.5)]" />
                            <span className="text-sm font-medium">Out for call</span>
                        </button>
                        <button
                            onClick={() => onStatusChange("completed")}
                            className={`flex items-center gap-3 w-full p-3 rounded-lg border transition-all ${status === "completed" ? "bg-foreground/5 border-foreground/20" : "border-transparent opacity-50 hover:opacity-100"}`}
                        >
                            <div className="w-3 h-3 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.5)]" />
                            <span className="text-sm font-medium">Completed</span>
                        </button>
                    </div>
                </section>

                {/* Project Thumbnail */}
                <section className="flex flex-col space-y-4 pb-1">
                    <h3 className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold flex items-center justify-between">
                        Project Thumbnail
                    </h3>

                    <div className="flex flex-col gap-3 rounded-2xl border-2 border-border/60 bg-background p-5 h-[250px] relative overflow-hidden group">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleThumbnailUpload}
                        />

                        {!thumbnail ? (
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="flex flex-col items-center justify-center gap-3 flex-1 rounded-xl border border-dashed border-border/40 text-muted-foreground/40 hover:border-primary/50 hover:text-muted-foreground transition-all h-full"
                            >
                                <Image className="h-8 w-8" />
                                <span className="text-sm">Upload project thumbnail</span>
                            </button>
                        ) : (
                            <div className="absolute inset-0 w-full h-full p-2">
                                <div className="relative w-full h-full rounded-xl overflow-hidden border border-border/20">
                                    <img
                                        src={thumbnail}
                                        alt="Project Thumbnail"
                                        className="w-full h-full object-cover"
                                    />
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onThumbnailChange(""); }}
                                        className="absolute top-3 right-3 bg-black/70 hover:bg-black rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                                    >
                                        <X className="h-4 w-4 text-white" />
                                    </button>
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity text-white text-sm font-medium"
                                    >
                                        Click to replace
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {cropModalOpen && (
                <ImageCropModal
                    title="Fit Banner Image to Screen Size"
                    isOpen={cropModalOpen}
                    onClose={() => {
                        setCropModalOpen(false);
                        setBannerImageToCrop("");
                    }}
                    imageSrc={bannerImageToCrop}
                    aspectRatio={bannerAspect}
                    onCropComplete={async (blob) => onBannerChange(await uploadCroppedImage(blob, "banners"))}
                />
            )}

            {thumbCropModalOpen && (
                <ImageCropModal
                    title="Fit Thumbnail to Project Card"
                    isOpen={thumbCropModalOpen}
                    onClose={() => {
                        setThumbCropModalOpen(false);
                        setThumbImageToCrop("");
                    }}
                    imageSrc={thumbImageToCrop}
                    aspectRatio={thumbAspect}
                    onCropComplete={async (blob) => onThumbnailChange(await uploadCroppedImage(blob, "thumbnails"))}
                />
            )}
        </motion.div>
    );
}


