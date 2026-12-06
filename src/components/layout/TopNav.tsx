import { useState } from "react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { User, LogOut, Settings, Inbox } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { useProfile } from "@/contexts/ProfileContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/auth";
import { toast } from "sonner";
import { ThemeToggle } from "./ThemeToggle";
import { useRequireAuthNavigate } from "@/hooks/useRequireAuthNavigate";

interface TopNavProps {
  className?: string;
}

export function TopNav({ className }: TopNavProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const { scrollY } = useScroll();
  const { setIsLoginModalOpen, setIsSettingsModalOpen, user } = useApp();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const navigateWithAuth = useRequireAuthNavigate();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsScrolled(latest > 50);
  });

  return (
    <motion.nav
      layout
      transition={{ duration: 0.4, ease: "easeInOut" }}
      className={cn(
        "fixed top-0 left-0 right-0 z-[60] transition-all duration-300 border-b border-border/50 overflow-hidden",
        className
      )}
    >
      <div className="grid grid-cols-2 items-stretch min-h-[6rem] lg:min-h-[7.5rem]">
        <motion.div
          layout
          onClick={() => navigate("/")}
          className="bg-black cursor-pointer px-[2rem] lg:px-[3.125rem] flex items-center justify-start"
        >
          <img
            src="/mm_typo.png"
            alt="mesh.muses"
            className="h-[2rem] md:h-[2.5rem] lg:h-[3.125rem] w-auto object-contain transition-all duration-300"
          />
        </motion.div>
        <motion.div
          layout
          className={cn(
            "px-[2rem] lg:px-[3.125rem] flex items-center justify-end gap-2 md:gap-3 text-[12px] lg:text-[14px] tracking-widest text-foreground font-normal transition-all duration-300 whitespace-nowrap",
            isScrolled
              ? "bg-background/80 backdrop-blur-md shadow-lg"
              : "bg-background/40 backdrop-blur-sm"
          )}
        >
          <div className="hidden xl:flex items-center gap-4 lg:gap-6 mr-2 lg:mr-4 text-[10px] lg:text-[12px]">
            <button
              onClick={() => navigate("/about")}
              className="hover:text-primary transition-colors whitespace-nowrap"
            >
              ABOUT
            </button>
            <button
              onClick={() => navigateWithAuth("/gallery")}
              className="hover:text-primary transition-colors whitespace-nowrap"
            >
              DISCOVER
            </button>
            <button
              onClick={() => navigateWithAuth("/calls")}
              className="hover:text-primary transition-colors whitespace-nowrap"
            >
              CALL FOR MUSES
            </button>
            {user && (
              <>
                <button
                  onClick={() => navigate("/workshelf")}
                  className="hover:text-primary transition-colors whitespace-nowrap"
                >
                  MY WORKSHELF
                </button>
                <Button
                  onClick={() => navigate("/project/new")}
                  className="bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[0.75rem] lg:text-[0.875rem] h-[2rem] lg:h-[2.25rem] px-[0.75rem] lg:px-[1rem] tracking-widest"
                >
                  START A PROJECT
                </Button>
              </>
            )}
          </div>

          <ThemeToggle />

          {user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/inbox")}
              className="shrink-0 rounded-full hover:bg-foreground/10 flex items-center justify-center p-0 w-[1.86rem] h-[1.86rem] lg:w-[2.17rem] lg:h-[2.17rem]"
            >
              <Inbox className="w-[1.86rem] h-[1.86rem] lg:w-[2.17rem] lg:h-[2.17rem] text-foreground" strokeWidth={2.5} />
            </Button>
          )}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 rounded-full w-[1.86rem] h-[1.86rem] lg:w-[2.17rem] lg:h-[2.17rem] bg-foreground/10 hover:bg-foreground/20 overflow-hidden p-0"
                >
                  {profile?.photo_url ? (
                    <img
                      src={profile.photo_url}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="w-[1rem] h-[1rem] lg:w-[1.125rem] lg:h-[1.125rem] text-foreground" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={12} className="w-[15rem] z-[100] bg-popover text-popover-foreground border-border">
                <div className="flex flex-col space-y-1 p-2">
                  <p className="text-sm font-medium">{user.email}</p>
                  <p className="text-xs text-muted-foreground">Manage your account</p>
                </div>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem onClick={() => navigate('/profile')} className="hover:bg-accent hover:text-accent-foreground">
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsSettingsModalOpen(true)} className="hover:bg-accent hover:text-accent-foreground">
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem
                  onClick={async () => {
                    if (await signOut()) return; // page is reloading
                    navigate("/");
                    toast.success("Signed out successfully");
                  }}
                  className="text-red-600 focus:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              onClick={() => setIsLoginModalOpen(true)}
              className="bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[11px] md:text-[14px] h-8 md:h-9 px-3 md:px-4 tracking-widest transition-all active:scale-95"
            >
              SIGN IN
            </Button>
          )}
        </motion.div>

      </div>
    </motion.nav>
  );
}
