import { useState, useEffect } from "react";
import { useLatestCallback } from "@/hooks/useLatestCallback";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, ExternalLink, UserPlus, UserMinus, Edit, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

/** Profile fields shown on the page (email only present on your own profile). */
type ProfileView = Pick<
  Tables<"profiles">,
  "id" | "muse_name" | "photo_url" | "bio" | "bio_cta_text" | "bio_cta_url" | "location"
> & { email?: string };
import { toast } from "sonner";
import { EditProfileModal } from "@/components/modals/EditProfileModal";
import { EmptyGridPlaceholder } from "@/components/shared/EmptyGridPlaceholder";
import { ProjectCard } from "@/components/project/ProjectCard";
import { useProfile } from "@/contexts/ProfileContext";
import { PROJECT_CARD_COLUMNS, toProjectItem, type ProjectItem } from "@/lib/projects";

export default function Profile() {
  const { refreshProfile } = useProfile();
  const { userId } = useParams<{ userId?: string }>();
  const [activeMainTab, setActiveMainTab] = useState("WORKSHELF");
  const [activeWorkshelfTab, setActiveWorkshelfTab] = useState("My Projects");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [stats, setStats] = useState({ followers: 0, following: 0, projects: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);

  const loadProfile = async () => {
    try {
      // Get current user from session
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.user) {
        console.log("No active session");
        setLoading(false);
        return;
      }

      const currentUser = session.user;
      setCurrentUserId(currentUser.id);

      // Determine which profile to load
      const profileId = userId || currentUser.id;
      const viewingOwnProfile = profileId === currentUser.id;
      setIsOwnProfile(viewingOwnProfile);

      // Set initial tab based on view type
      setActiveMainTab(viewingOwnProfile ? "MY WORKSHELF" : "WORKSHELF");

      try {
        // For own profile: fetch all fields including email
        // For other profiles: exclude email (privacy)
        const selectFields = viewingOwnProfile
          ? "*"
          : "id, muse_name, photo_url, bio, bio_cta_text, bio_cta_url, location, social_links, created_at, updated_at";

        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select(selectFields)
          .eq("id", profileId)
          .single();

        if (!profileError && profileData) {
          setProfile(profileData as unknown as ProfileView);
        } else {
          // Profile not found or error
          console.log("Profile not found or error:", profileError);
          if (viewingOwnProfile) {
            // Fallback for own profile
            setProfile({
              id: currentUser.id,
              email: currentUser.email || "",
              muse_name: currentUser.user_metadata?.muse_name || "Anonymous Muse",
              photo_url: null,
              bio: null,
              bio_cta_text: null,
              bio_cta_url: null,
              location: null
            });
          } else {
            // Can't load other user's profile
            setProfile(null);
          }
        }
      } catch (profileErr) {
        console.log("Profile query failed:", profileErr);
        setProfile(null);
      }

      // Load stats
      try {
        await loadStats(profileId);
      } catch (statsErr) {
        console.log("Stats loading failed, using defaults:", statsErr);
        setStats({ followers: 0, following: 0, projects: 0 });
      }

      // Load projects
      await loadProjects(profileId, viewingOwnProfile);

      // Check if following this user (only if viewing someone else's profile)
      if (!viewingOwnProfile) {
        try {
          const { data } = await supabase
            .from("follows")
            .select("id")
            .eq("follower_id", currentUser.id)
            .eq("following_id", profileId)
            .maybeSingle();

          setIsFollowing(!!data);
        } catch (err) {
          console.log("Error checking follow status:", err);
        }
      }
    } catch (error) {
      console.error("Critical error in loadProfile:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async (profileId: string, isOwnProfile: boolean = false) => {
    setProjectsLoading(true);
    try {
      const { data, error } = await supabase
        .from('projects')
        .select(PROJECT_CARD_COLUMNS)
        .eq('user_id', profileId)
        .is('parent_id', null)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const mappedProjects: ProjectItem[] = data.map((p) => ({ ...toProjectItem(p), count: 0 }));
        setProjects(mappedProjects);

        // Update visual project stats exactly matching grid filtering rules
        const visibleCount = isOwnProfile 
            ? mappedProjects.length 
            : mappedProjects.filter(p => p.status === "ongoing" || p.status === "completed").length;
            
        setStats(prev => ({ ...prev, projects: visibleCount }));
      }
    } catch (err) {
      console.error('Error loading projects:', err);
    } finally {
      setProjectsLoading(false);
    }
  };

  const loadStats = async (userId: string) => {
    try {
      // Cast to any to bypass strict type checking issues with library version
      const { data: followers } = await supabase.rpc("get_follower_count", { profile_id: userId });
      const { data: following } = await supabase.rpc("get_following_count", { profile_id: userId });

      setStats(prev => ({
        ...prev,
        followers: (typeof followers === 'number') ? followers : 0,
        following: (typeof following === 'number') ? following : 0,
      }));
    } catch (error) {
      console.log("Error loading stats, using defaults:", error);
      setStats(prev => ({ ...prev, followers: 0, following: 0 }));
    }
  };

  const handleFollow = async () => {
    if (!currentUserId || !profile) return;

    try {
      if (isFollowing) {
        // Unfollow
        await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("following_id", profile.id);

        setIsFollowing(false);
        setStats(prev => ({ ...prev, followers: prev.followers - 1 }));
        toast.success("Unfollowed");
      } else {
        // Follow
        // Cast to any to bypass type error
        await supabase.from("follows").insert({
          follower_id: currentUserId,
          following_id: profile.id
        });

        setIsFollowing(true);
        setStats(prev => ({ ...prev, followers: prev.followers + 1 }));
        toast.success("Following");
      }
    } catch (error) {
      toast.error(error.message || "Failed to update follow status");
    }
  };

  const loadProfileLatest = useLatestCallback(loadProfile);
  useEffect(() => {
    loadProfileLatest();
  }, [userId, loadProfileLatest]);

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse text-muted-foreground">Loading profile...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">
          {userId ? "Profile not found" : "Please sign in to view your profile"}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 pb-20 max-w-6xl mx-auto">
      {/* Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="grid grid-cols-[auto_1fr] md:flex md:flex-row items-start gap-x-4 gap-y-0 md:gap-6">
          {/* Profile Photo */}
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shrink-0">
            {profile.photo_url ? (
              <img src={profile.photo_url} alt={profile.muse_name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-foreground text-2xl md:text-3xl font-bold">
                {profile.muse_name?.[0]?.toUpperCase() || "U"}
              </span>
            )}
          </div>

          {/* Profile Info - Moves to next row on mobile via col-span-2 */}
          <div className="col-span-2 mt-4 md:mt-0 md:flex-1">
            <h1 className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold mb-1">{profile.muse_name || "Anonymous Muse"}</h1>
            {/* Only show email for own profile */}
            {isOwnProfile && profile.email && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                <span>{profile.email}</span>
                <Lock className="h-3 w-3" />
              </div>
            )}

            {profile.bio && (
              <div className="mb-3">
                <p className="text-base md:text-lg leading-relaxed font-light">{profile.bio}</p>
                {profile.bio_cta_text && profile.bio_cta_url && (
                  <a
                    href={profile.bio_cta_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-2"
                  >
                    {profile.bio_cta_text}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            {profile.location && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                {profile.location}
              </div>
            )}
          </div>

          {/* Actions & Stats - Places on right of image on mobile */}
          <div className="col-start-2 row-start-1 justify-self-end flex flex-col items-end gap-3 md:gap-4 md:w-auto">
            {/* Stats */}
            <div className="flex items-center gap-4 md:gap-6 text-center">
              <div>
                <p className="text-lg md:text-xl font-bold">{stats.followers}</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">Followers</p>
              </div>
              <div>
                <p className="text-lg md:text-xl font-bold">{stats.following}</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">Following</p>
              </div>
              <div>
                <p className="text-lg md:text-xl font-bold">{stats.projects}</p>
                <p className="text-[10px] md:text-xs text-muted-foreground">Projects</p>
              </div>
            </div>

            {/* Action Button */}
            {isOwnProfile ? (
              <Button onClick={() => setIsEditModalOpen(true)} size="sm" className="w-full h-8 md:h-9 text-xs md:text-sm">
                <Edit className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                Edit Profile
              </Button>
            ) : (
              <Button
                onClick={handleFollow}
                variant={isFollowing ? "outline" : "default"}
                size="sm"
                className="w-full h-8 md:h-9 text-xs md:text-sm"
              >
                {isFollowing ? (
                  <>
                    <UserMinus className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Unfollow
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Follow
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Divider */}
      <div className="border-t border-border mb-6" />



      {/* Main Tabs (Toggle Menu) */}
      <div className="mb-8 w-full max-w-md mx-auto">
        <div className="grid grid-cols-2 bg-muted/30 rounded-xl h-9 md:h-10 items-center overflow-hidden p-0.5">
          {/* Dynamic tabs based on owner vs visitor view */}
          <button
            onClick={() => setActiveMainTab(isOwnProfile ? "MY WORKSHELF" : "WORKSHELF")}
            className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeMainTab === (isOwnProfile ? "MY WORKSHELF" : "WORKSHELF")
              ? "bg-foreground text-background shadow-sm rounded-md"
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-md"
              }`}
          >
            {isOwnProfile ? "MY WORKSHELF" : "WORKSHELF"}
          </button>
          <button
            onClick={() => setActiveMainTab(isOwnProfile ? "MY CALLS" : "CALLS")}
            className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeMainTab === (isOwnProfile ? "MY CALLS" : "CALLS")
              ? "bg-foreground text-background shadow-sm rounded-lg"
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg"
              }`}
          >
            {isOwnProfile ? "MY CALLS" : "CALLS"}
          </button>
        </div>
      </div>

      {/* Workshelf Sub-tabs - Only show for owner view */}
      {(activeMainTab === "MY WORKSHELF" || activeMainTab === "WORKSHELF") && isOwnProfile && (
        <div className="border-b border-border mb-6">
          <div className="flex items-center gap-1">
            {["My Projects", "Work in Progress"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveWorkshelfTab(tab)}
                className={`relative px-4 py-2 text-sm font-medium transition-colors ${activeWorkshelfTab === tab
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
                  } flex items-center gap-2`}
              >
                {tab}
                {tab === "Work in Progress" && <Lock className="h-3 w-3" />}
                {activeWorkshelfTab === tab && (
                  <motion.div
                    layoutId="activeWorkshelfTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground"
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab Content */}
      <motion.div
        key={`${activeMainTab}-${activeWorkshelfTab}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {projectsLoading ? (
          <EmptyGridPlaceholder 
            count={8} 
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" 
          />
        ) : (
          <div className="w-full">
            {(() => {
              const filteredProjects = projects.filter(p => {
                if (activeMainTab === "MY WORKSHELF" || activeMainTab === "WORKSHELF") {
                  if (isOwnProfile) {
                    if (activeWorkshelfTab === "My Projects") {
                      return p.status === "ongoing" || p.status === "completed";
                    } else if (activeWorkshelfTab === "Work in Progress") {
                      return p.status === "planning" || !p.status;
                    }
                  } else {
                    // Visitor view shows all non-private projects (assuming ongoing/completed/out_for_call are public)
                    // For now, let's just show ongoing/completed in the general workshelf
                    return p.status === "ongoing" || p.status === "completed";
                  }
                } else if (activeMainTab === "MY CALLS" || activeMainTab === "CALLS") {
                  return p.status === "out_for_call";
                }
                return false;
              });

              const clusters = filteredProjects.filter(p => p.type === "cluster");
              const normalProjects = filteredProjects.filter(p => p.type === "project");

              if (filteredProjects.length === 0) {
                return (
                  <div className="py-20 text-center w-full">
                    <p className="text-xl text-muted-foreground mb-2">No projects found</p>
                    <p className="text-sm text-muted-foreground/60">This section is currently empty.</p>
                  </div>
                );
              }

              return (
                <div className="space-y-12">
                     {/* Clusters list */}
                     {clusters.length > 0 && (
                         <div className="space-y-4">
                              <h3 className="text-xs md:text-sm font-medium tracking-widest uppercase text-muted-foreground">
                                   PROJECT CLUSTERS
                              </h3>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
                                   {clusters.map((project, i) => (
                                       <ProjectCard key={project.id} project={project} index={i} isVisitor={!isOwnProfile} />
                                   ))}
                              </div>
                         </div>
                     )}

                     {/* Divider */}
                     {clusters.length > 0 && normalProjects.length > 0 && (
                         <hr className="border-foreground/10" />
                     )}

                     {/* Normal projects list */}
                     {normalProjects.length > 0 && (
                         <div className="space-y-4">
                              <h3 className="text-xs md:text-sm font-medium tracking-widest uppercase text-muted-foreground">
                                   {activeMainTab === "MY CALLS" || activeMainTab === "CALLS" ? "CALLS" : "PROJECTS"}
                              </h3>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                   {normalProjects.map((project, i) => (
                                       <ProjectCard key={project.id} project={project} index={i + clusters.length} isVisitor={!isOwnProfile} />
                                   ))}
                              </div>
                         </div>
                     )}
                </div>
              );
            })()}
          </div>
        )}
      </motion.div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        profile={profile}
        onProfileUpdated={() => {
          loadProfile();
          refreshProfile(); // keep the top-nav avatar in sync
        }}
      />
    </div>
  );
}
