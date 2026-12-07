import { Suspense, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { TopNav } from "./TopNav";
import { MobileNav } from "./MobileNav";
import { LoginModal } from "@/components/modals/LoginModal";
import { CreateClusterModal } from "@/components/modals/CreateClusterModal";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { CommandPalette } from "@/components/modals/CommandPalette";
import { PageLoading } from "@/components/shared/PageLoading";

export function MainLayout() {
  const { setIsCommandPaletteOpen } = useApp();

  // Command palette keyboard shortcut (Ctrl/Cmd + K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [setIsCommandPaletteOpen]);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="min-h-[calc(100vh-4rem)] pb-[5rem] md:pb-0 pt-[9.5rem] lg:pt-[11rem]">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>

      <MobileNav />

      {/* Global modals */}
      <LoginModal />
      <CreateClusterModal />
      <SettingsModal />
      <CommandPalette />
    </div>
  );
}
