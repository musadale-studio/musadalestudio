import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { useAuth } from "@/hooks/useAuth";
import type { ProjectItem, WorkshelfTab } from "@/lib/projects";

interface AppContextType {
  // Auth
  user: User | null;
  session: Session | null;
  authLoading: boolean;

  // Global modals
  isLoginModalOpen: boolean;
  setIsLoginModalOpen: (open: boolean) => void;
  isCreateClusterModalOpen: boolean;
  setIsCreateClusterModalOpen: (open: boolean) => void;
  isSettingsModalOpen: boolean;
  setIsSettingsModalOpen: (open: boolean) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;

  // Workshelf
  activeWorkshelfTab: WorkshelfTab;
  setActiveWorkshelfTab: (tab: WorkshelfTab) => void;
  editingCluster: ProjectItem | null;
  setEditingCluster: (cluster: ProjectItem | null) => void;

  /** Increments whenever project data changes, so lists can refetch. */
  projectsVersion: number;
  refreshProjects: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, session, loading: authLoading } = useAuth();

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isCreateClusterModalOpen, setIsCreateClusterModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [activeWorkshelfTab, setActiveWorkshelfTab] = useState<WorkshelfTab>("work-in-progress");
  const [editingCluster, setEditingCluster] = useState<ProjectItem | null>(null);
  const [projectsVersion, setProjectsVersion] = useState(0);

  const refreshProjects = useCallback(() => setProjectsVersion((v) => v + 1), []);

  const value = useMemo<AppContextType>(
    () => ({
      user,
      session,
      authLoading,
      isLoginModalOpen,
      setIsLoginModalOpen,
      isCreateClusterModalOpen,
      setIsCreateClusterModalOpen,
      isSettingsModalOpen,
      setIsSettingsModalOpen,
      isCommandPaletteOpen,
      setIsCommandPaletteOpen,
      activeWorkshelfTab,
      setActiveWorkshelfTab,
      editingCluster,
      setEditingCluster,
      projectsVersion,
      refreshProjects,
    }),
    [
      user,
      session,
      authLoading,
      isLoginModalOpen,
      isCreateClusterModalOpen,
      isSettingsModalOpen,
      isCommandPaletteOpen,
      activeWorkshelfTab,
      editingCluster,
      projectsVersion,
      refreshProjects,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
