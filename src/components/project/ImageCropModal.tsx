import { useState, useCallback } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ImageCropModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    imageSrc: string;
    aspectRatio: number;
    /** Receives the cropped image as a JPEG blob. May be async (e.g. upload); the modal waits for it. */
    onCropComplete: (cropped: Blob) => void | Promise<void>;
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.addEventListener("load", () => resolve(image));
        image.addEventListener("error", (error) => reject(error));
        image.setAttribute("crossOrigin", "anonymous");
        image.src = url;
    });
}

async function cropToBlob(imageSrc: string, pixelCrop: Area): Promise<Blob> {
    const image = await loadImage(imageSrc);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No 2d context");

    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;
    ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);

    return new Promise((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas toBlob failed"))), "image/jpeg", 0.92),
    );
}

/** Generic crop dialog used for project banners and thumbnails. */
export function ImageCropModal({ isOpen, onClose, title, imageSrc, aspectRatio, onCropComplete }: ImageCropModalProps) {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const handleCropAreaChange = useCallback((_area: Area, areaPixels: Area) => {
        setCroppedAreaPixels(areaPixels);
    }, []);

    const handleSave = async () => {
        if (!croppedAreaPixels) return;
        setIsSaving(true);
        try {
            const blob = await cropToBlob(imageSrc, croppedAreaPixels);
            await onCropComplete(blob);
            onClose();
        } catch (e) {
            console.error("Error cropping image:", e);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
            <DialogContent className="bg-background border-foreground/10 text-foreground max-w-4xl p-6 md:p-10 shadow-[0_0_100px_rgba(0,0,0,0.8)] backdrop-blur-3xl">
                <DialogHeader>
                    <DialogTitle className="text-xl md:text-2xl font-light tracking-widest uppercase mb-4 text-center">{title}</DialogTitle>
                </DialogHeader>
                <div className="relative w-full h-[60vh] bg-black/50 rounded-2xl overflow-hidden mt-4 border border-foreground/10">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        aspect={aspectRatio}
                        onCropChange={setCrop}
                        onCropComplete={handleCropAreaChange}
                        onZoomChange={setZoom}
                        showGrid={false}
                        classes={{ containerClassName: "rounded-2xl" }}
                    />
                </div>
                <div className="flex justify-center mt-6 z-10 w-full relative">
                    <span className="text-[10px] text-muted-foreground/60 uppercase tracking-widest">Pinch or scroll to zoom. Drag to reposition.</span>
                </div>
                <DialogFooter className="mt-8 flex flex-col sm:flex-row justify-center gap-4 w-full">
                    <Button variant="ghost" onClick={onClose} disabled={isSaving} className="h-12 px-8 uppercase tracking-widest text-[10px] font-bold border-foreground/20 hover:bg-foreground/5 border rounded-xl">Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving || !croppedAreaPixels} className="h-12 px-10 bg-foreground text-background hover:bg-foreground/90 font-bold tracking-widest uppercase text-[10px] rounded-xl shadow-xl shadow-foreground/10 hover:scale-105 transition-all outline-none">
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Crop & Upload"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
