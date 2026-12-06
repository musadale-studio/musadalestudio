import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Camera } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface EditProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    profile: {
        muse_name: string;
        photo_url: string | null;
        bio: string | null;
        bio_cta_text: string | null;
        bio_cta_url: string | null;
        location: string | null;
    };
    onProfileUpdated: () => void;
}

export function EditProfileModal({
    isOpen,
    onClose,
    profile,
    onProfileUpdated,
}: EditProfileModalProps) {
    const [museName, setMuseName] = useState(profile.muse_name || "");
    const [photoUrl, setPhotoUrl] = useState(profile.photo_url || "");
    const [bio, setBio] = useState(profile.bio || "");
    const [bioCtaText, setBioCtaText] = useState(profile.bio_cta_text || "");
    const [bioCtaUrl, setBioCtaUrl] = useState(profile.bio_cta_url || "");
    const [location, setLocation] = useState(profile.location || "");
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setMuseName(profile.muse_name || "");
            setPhotoUrl(profile.photo_url || "");
            setBio(profile.bio || "");
            setBioCtaText(profile.bio_cta_text || "");
            setBioCtaUrl(profile.bio_cta_url || "");
            setLocation(profile.location || "");
            setPhotoFile(null);
            setPhotoPreview(null);
        }
    }, [isOpen, profile]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                toast.error("File size must be less than 5MB");
                return;
            }
            setPhotoFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setPhotoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const uploadPhoto = async (file: File): Promise<string> => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}-${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('profile-photos')
            .upload(filePath, file, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
            .from('profile-photos')
            .getPublicUrl(filePath);

        return publicUrl;
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            // Validate bio length (max 20 words)
            const wordCount = bio.trim().split(/\s+/).filter(Boolean).length;
            if (wordCount > 20) {
                toast.error("Bio must be 20 words or less");
                setLoading(false);
                return;
            }

            let finalPhotoUrl = photoUrl;

            // Upload photo if a new file was selected
            if (photoFile) {
                setUploading(true);
                try {
                    finalPhotoUrl = await uploadPhoto(photoFile);
                } catch (error) {
                    toast.error("Failed to upload photo: " + error.message);
                    setUploading(false);
                    setLoading(false);
                    return;
                }
                setUploading(false);
            }

            const { error } = await supabase.from("profiles")
                .update({
                    muse_name: museName.trim(),
                    photo_url: finalPhotoUrl.trim() || null,
                    bio: bio.trim() || null,
                    bio_cta_text: bioCtaText.trim() || null,
                    bio_cta_url: bioCtaUrl.trim() || null,
                    location: location.trim() || null,
                })
                .eq("id", user.id);

            if (error) throw error;

            toast.success("Profile updated successfully!");
            onProfileUpdated();
            onClose();
        } catch (error) {
            toast.error(error.message || "Failed to update profile");
        } finally {
            setLoading(false);
        }
    };

    const handleRemovePhoto = () => {
        setPhotoUrl("");
        setPhotoFile(null);
        setPhotoPreview(null);
    };

    const wordCount = bio.trim().split(/\s+/).filter(Boolean).length;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden isolation-isolate">
                <DialogHeader className="p-6 pb-2 border-b">
                    <DialogTitle>Edit Profile</DialogTitle>
                </DialogHeader>

                <div
                    className="flex-1 overflow-y-auto p-6 pt-4 space-y-4 min-h-0 z-[201] overscroll-contain"
                    onWheel={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                >
                    {/* Profile Photo */}
                    <div className="space-y-2">
                        <Label>Profile Photo</Label>
                        <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-full overflow-hidden bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shrink-0">
                                {photoPreview || photoUrl ? (
                                    <img
                                        src={photoPreview || photoUrl}
                                        alt="Profile"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <Camera className="h-8 w-8 text-foreground" />
                                )}
                            </div>
                            <div className="flex-1 space-y-2">
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => document.getElementById('photo-upload')?.click()}
                                        disabled={uploading}
                                    >
                                        <Camera className="h-4 w-4 mr-2" />
                                        {uploading ? "Uploading..." : "Upload Photo"}
                                    </Button>
                                    <input
                                        id="photo-upload"
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                    {(photoUrl || photoPreview) && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={handleRemovePhoto}
                                        >
                                            Remove
                                        </Button>
                                    )}
                                </div>
                                <Input
                                    placeholder="Or paste photo URL"
                                    value={photoUrl}
                                    onChange={(e) => setPhotoUrl(e.target.value)}
                                    className="bg-secondary border-border text-xs"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Muse Name */}
                    <div className="space-y-2">
                        <Label htmlFor="museName">Muse Name</Label>
                        <Input
                            id="museName"
                            value={museName}
                            onChange={(e) => setMuseName(e.target.value)}
                            className="bg-secondary border-border"
                            required
                        />
                    </div>

                    {/* Bio */}
                    <div className="space-y-2">
                        <Label htmlFor="bio">
                            Bio <span className="text-xs text-muted-foreground">({wordCount}/20 words)</span>
                        </Label>
                        <Textarea
                            id="bio"
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            className="bg-secondary border-border resize-none"
                            rows={3}
                            placeholder="A short bio about yourself..."
                        />
                    </div>

                    {/* Bio CTA */}
                    <div className="space-y-2">
                        <Label>Bio Call-to-Action (Optional)</Label>
                        <div className="grid grid-cols-2 gap-2">
                            <Input
                                placeholder="Button text"
                                value={bioCtaText}
                                onChange={(e) => setBioCtaText(e.target.value)}
                                className="bg-secondary border-border"
                            />
                            <Input
                                placeholder="URL"
                                value={bioCtaUrl}
                                onChange={(e) => setBioCtaUrl(e.target.value)}
                                className="bg-secondary border-border"
                            />
                        </div>
                    </div>

                    {/* Location */}
                    <div className="space-y-2">
                        <Label htmlFor="location">Location</Label>
                        <Input
                            id="location"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            className="bg-secondary border-border"
                            placeholder="City, Country"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-4">
                        <Button variant="outline" onClick={onClose} disabled={loading}>
                            Cancel
                        </Button>
                        <Button onClick={handleSave} disabled={loading || wordCount > 20}>
                            {loading ? "Saving..." : "Save Changes"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
