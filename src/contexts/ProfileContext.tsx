import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useLatestCallback } from "@/hooks/useLatestCallback";
import { useApp } from "./AppContext";
import { supabase } from "@/integrations/supabase/client";

interface ProfileData {
    id: string;
    email: string;
    muse_name: string;
    photo_url: string | null;
    bio: string | null;
    bio_cta_text: string | null;
    bio_cta_url: string | null;
    location: string | null;
}

interface ProfileContextType {
    profile: ProfileData | null;
    loading: boolean;
    refreshProfile: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: ReactNode }) {
    const { user } = useApp();
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [loading, setLoading] = useState(false);

    const fetchProfile = async () => {
        if (!user) {
            setProfile(null);
            return;
        }

        setLoading(true);
        try {
            const { data, error } = await supabase
                .from("profiles")
                .select("id, email, muse_name, photo_url, bio, bio_cta_text, bio_cta_url, location")
                .eq("id", user.id)
                .maybeSingle();

            if (error) {
                console.warn("Failed to fetch profile:", error);
                // Create fallback profile from user data
                setProfile({
                    id: user.id,
                    email: user.email || "",
                    muse_name: user.user_metadata?.muse_name || "Anonymous Muse",
                    photo_url: null,
                    bio: null,
                    bio_cta_text: null,
                    bio_cta_url: null,
                    location: null,
                });
            } else if (data) {
                setProfile(data);
            } else {
                // No profile in database, use fallback
                setProfile({
                    id: user.id,
                    email: user.email || "",
                    muse_name: user.user_metadata?.muse_name || "Anonymous Muse",
                    photo_url: null,
                    bio: null,
                    bio_cta_text: null,
                    bio_cta_url: null,
                    location: null,
                });
            }
        } catch (err) {
            console.error("Unexpected error fetching profile:", err);
        } finally {
            setLoading(false);
        }
    };

    const refreshProfile = useLatestCallback(fetchProfile);
    const userId = user?.id;

    // Only re-fetch when the signed-in user changes (not on every token refresh).
    useEffect(() => {
        refreshProfile();
    }, [userId, refreshProfile]);

    return (
        <ProfileContext.Provider value={{ profile, loading, refreshProfile }}>
            {children}
        </ProfileContext.Provider>
    );
}

export function useProfile() {
    const context = useContext(ProfileContext);
    if (context === undefined) {
        throw new Error("useProfile must be used within a ProfileProvider");
    }
    return context;
}
