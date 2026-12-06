import { BookOpen, FolderOpen, Orbit, Library, type LucideIcon } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { useRequireAuthNavigate } from "@/hooks/useRequireAuthNavigate";
import { cn } from "@/lib/utils";

function NavIconButton({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        "flex items-center justify-center transition-colors",
        active ? "text-foreground" : "text-muted-foreground"
      )}
    >
      <Icon className={cn("h-[1.75rem] w-[1.75rem]", active && "text-primary")} />
    </button>
  );
}

export function MobileNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigateWithAuth = useRequireAuthNavigate();
  const { user } = useApp();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 xl:hidden">
      <nav className="w-[75%] [@media(max-aspect-ratio:4/3)]:w-[82%] [@media(max-aspect-ratio:1/1)]:w-[88%] mx-auto mb-[1.5rem] rounded-xl border border-border/50 bg-background/80 backdrop-blur-md shadow-lg">
        <div className="flex items-center justify-between h-[4rem] px-[2.5rem] [@media(max-aspect-ratio:4/3)]:px-[3rem] [@media(max-aspect-ratio:1/1)]:px-[3.5rem]">
          <NavIconButton icon={BookOpen} label="About" active={isActive("/about")} onClick={() => navigate("/about")} />

          <NavIconButton
            icon={FolderOpen}
            label="Discover"
            active={isActive("/gallery")}
            onClick={() => navigateWithAuth("/gallery")}
          />

          {/* Create — center */}
          <button
            onClick={() => navigateWithAuth("/project/new")}
            className="h-[2.75rem] px-[1rem] rounded-xl bg-foreground text-background flex items-center justify-center hover:scale-110 active:scale-90 transition-all font-sans"
          >
            <span className="uppercase font-medium text-[1.25rem] tracking-widest whitespace-nowrap leading-none pt-0.5">
              CREATE
            </span>
          </button>

          <NavIconButton
            icon={Orbit}
            label="Call for muses"
            active={isActive("/calls")}
            onClick={() => navigateWithAuth("/calls")}
          />

          {/* Workshelf (signed-in only) or spacer to keep layout balanced */}
          {user ? (
            <NavIconButton
              icon={Library}
              label="My workshelf"
              active={isActive("/workshelf")}
              onClick={() => navigate("/workshelf")}
            />
          ) : (
            <div className="w-[1.75rem]" aria-hidden="true" />
          )}
        </div>
      </nav>
    </div>
  );
}
