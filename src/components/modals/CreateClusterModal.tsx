import { useState, useEffect, useRef } from "react";
import { Image, Square, CheckSquare, ChevronDown, Search, X } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { findDuplicateProjectTitle, statusFilterForTab } from "@/lib/projects";
import { uploadToBucket } from "@/lib/storage";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export function CreateClusterModal() {
  const {
    isCreateClusterModalOpen,
    setIsCreateClusterModalOpen,
    activeWorkshelfTab,
    editingCluster,
    setEditingCluster,
    refreshProjects,
  } = useApp();

  useEffect(() => {
    if (isCreateClusterModalOpen) {
      setIsPrivate(activeWorkshelfTab !== "my-projects");
    }
  }, [isCreateClusterModalOpen, activeWorkshelfTab]);

  useEffect(() => {
    if (editingCluster && isCreateClusterModalOpen) {
      setName(editingCluster.name || "");
      setThumbnail(editingCluster.thumbnail || "");
      setIsPrivate(editingCluster.isPrivate || false);
      
      const fetchClusterProjects = async () => {
         const { data } = await supabase
           .from('projects')
           .select('id')
           .eq('parent_id', editingCluster.id);
         if (data) {
            setSelectedProjects(data.map(p => p.id));
         }
      };
      fetchClusterProjects();
    } else if (!isCreateClusterModalOpen) {
       setName("");
       setThumbnail("");
       setIsPrivate(false);
       setSelectedProjects([]);
       setEditingCluster(null);
    }
  }, [editingCluster, isCreateClusterModalOpen, setEditingCluster]);
  const [name, setName] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { publicUrl } = await uploadToBucket("project-assets", `cluster_covers/${user.id}`, file);
      setThumbnail(publicUrl);
      toast.success("Cover image uploaded!");
    } catch (error) {
      toast.error(error.message || "Failed to upload image");
      console.error(error);
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    const loadProjects = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('projects')
        .select('id, title')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .eq('is_cluster', false);

      if (!editingCluster) {
        query = query.is('parent_id', null);
      }

      if (activeWorkshelfTab !== "recycle-bin") {
        query = query.or(statusFilterForTab(activeWorkshelfTab));
      }

      const { data } = await query;

      if (data) setProjects(data);
    };
    if (isCreateClusterModalOpen) {
      loadProjects();
    }
  }, [isCreateClusterModalOpen, activeWorkshelfTab, editingCluster]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (name.trim()) {
      setIsSaving(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        if (selectedProjects.length === 0) {
          toast.error("Please select at least one project to add to the cluster.");
          setIsSaving(false);
          return;
        }

        if (await findDuplicateProjectTitle(user.id, name, editingCluster?.id)) {
          toast.error("A cluster with this name already exists.");
          setIsSaving(false);
          return;
        }


        let clusterDataId = editingCluster?.id;
        let error;

        if (editingCluster) {
          const { error: upErr } = await supabase
            .from('projects')
            .update({
              title: name.trim(),
              thumbnail: thumbnail.trim() || null,
              is_private: isPrivate
            })
            .eq('id', editingCluster.id);
          error = upErr;
        } else {
          const { data, error: insErr } = await supabase
            .from('projects')
            .insert({
              title: name.trim(),
              is_private: isPrivate,
              is_cluster: true,
              user_id: user.id,
              thumbnail: thumbnail.trim() || null,
              status: activeWorkshelfTab === "my-projects" ? "ongoing" : "planning"
            })
            .select('id')
            .single();
          
          if (data) clusterDataId = data.id;
          error = insErr;
        }

        if (error) throw error;

        if (clusterDataId) {
          if (editingCluster) {
            await supabase
              .from('projects')
              .update({ parent_id: null })
              .eq('parent_id', clusterDataId);
          }

          if (selectedProjects.length > 0) {
            const { error: upErr } = await supabase
              .from('projects')
              .update({ parent_id: clusterDataId })
              .in('id', selectedProjects);
            if (upErr) throw upErr;
          }
        }

        toast.success(editingCluster ? "Cluster updated successfully" : "Cluster created successfully");
        setIsCreateClusterModalOpen(false);
        setName("");
        setThumbnail("");
        setIsPrivate(false);
        
        refreshProjects();
      } catch (error) {
        toast.error(error.message || "Failed to create cluster");
        console.error(error);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const filteredProjects = projects.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Dialog open={isCreateClusterModalOpen} onOpenChange={setIsCreateClusterModalOpen}>
        <DialogContent className={`transition-all duration-300 ${isOpen ? "sm:max-w-2xl" : "sm:max-w-md"}`}>
          <DialogHeader>
            <DialogTitle>{editingCluster ? "Edit cluster" : "Create a new cluster"}</DialogTitle>
            <DialogDescription>
              Clusters help you organize your saved inspiration.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 mt-4">
            <div className={`grid gap-6 ${isOpen ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"}`}>
              {/* Column 1: Main Form */}
              <div className="space-y-5">
                {/* Cover Image Preview */}
                <div 
                  className="aspect-video rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-secondary/50 overflow-hidden cursor-pointer hover:border-gray-500 transition-colors relative"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileChange} 
                    disabled={isUploading} 
                  />
                  {isUploading ? (
                    <p className="text-sm text-muted-foreground animate-pulse">Uploading...</p>
                  ) : thumbnail.trim() ? (
                    <>
                      <img src={thumbnail.trim()} alt="Cover Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        className="absolute top-2 right-2 p-1 rounded-full bg-black/60 backdrop-blur-sm border border-white/10 text-white/70 hover:text-white hover:bg-black/80 transition-all z-40"
                        onClick={(e) => {
                          e.stopPropagation();
                          setThumbnail("");
                        }}
                        title="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center p-4">
                      <Image className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                      <p className="text-xs text-muted-foreground">
                        Upload from device or provide URL below to set cover image
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cluster-cover">Cover Image URL</Label>
                  <Input
                    id="cluster-cover"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                    className="bg-secondary border-border text-sm h-10"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cluster-name">Cluster name</Label>
                  <Input
                    id="cluster-name"
                    placeholder="My inspiration"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-secondary border-border"
                  />
                </div>

                {/* Privacy managed automatically by tab context */}

                <div className="space-y-2">
                  <Label>Group projects</Label>
                  <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-full border border-border rounded-xl p-3 bg-secondary/30 flex items-center justify-between text-left h-12"
                  >
                    <span className="text-sm text-foreground">
                      {selectedProjects.length === 0 
                        ? "Select projects to group..." 
                        : `${selectedProjects.length} project(s) selected`}
                    </span>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>

                  {/* Selected items badges display */}
                  {selectedProjects.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {selectedProjects.map(id => {
                        const p = projects.find(item => item.id === id);
                        if (!p) return null;
                        return (
                          <div key={id} className="flex items-center gap-1 bg-foreground/5 border border-foreground/10 rounded-full px-2 py-0.5 text-[10px] text-foreground">
                            <span>{p.title}</span>
                            <button 
                              type="button" 
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProjects(prev => prev.filter(i => i !== id));
                              }}
                              className="text-muted-foreground hover:text-foreground"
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

              {/* Column 2: Searchable Drawer sidebar */}
              {isOpen && (
                <div className="border-t md:border-t-0 md:border-l border-foreground/10 pt-4 md:pt-0 md:pl-6 space-y-4 flex flex-col h-full">
                  <Label className="text-sm font-semibold text-foreground">Choose projects</Label>
                  <div className="relative flex items-center border border-foreground/10 rounded-lg bg-foreground/5 h-10 px-3">
                    <Search className="h-4 w-4 text-muted-foreground mr-2" />
                    <input
                      type="text"
                      placeholder="Search projects..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 outline-none flex-1"
                    />
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar max-h-[300px] md:max-h-[400px]">
                    {filteredProjects.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-2">No projects found</p>
                    ) : (
                      filteredProjects.map(p => (
                        <div 
                          key={p.id} 
                          className="group flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-foreground/5 transition-colors cursor-pointer"
                          onClick={() => {
                            if (selectedProjects.includes(p.id)) {
                              setSelectedProjects(prev => prev.filter(id => id !== p.id));
                            } else {
                              setSelectedProjects(prev => [...prev, p.id]);
                            }
                          }}
                        >
                          <div className="shrink-0 text-muted-foreground group-hover:text-foreground transition-colors">
                            {selectedProjects.includes(p.id) ? (
                              <CheckSquare className="h-4 w-4 text-foreground" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </div>
                          <span className="text-sm text-foreground flex-1">{p.title}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsCreateClusterModalOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim() || isSaving}>
                {isSaving ? (editingCluster ? "Saving..." : "Creating...") : (editingCluster ? "Save changes" : "Create cluster")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
    </Dialog>
  );
}


