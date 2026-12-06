import { useNavigate } from "react-router-dom";
import { Home, Compass, ShoppingBag, FolderOpen, User, Settings, Plus, Search, Bookmark } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

export function CommandPalette() {
  const navigate = useNavigate();
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    setIsCreateClusterModalOpen,
    setIsSettingsModalOpen
  } = useApp();

  const runCommand = (command: () => void) => {
    setIsCommandPaletteOpen(false);
    command();
  };

  return (
    <CommandDialog open={isCommandPaletteOpen} onOpenChange={setIsCommandPaletteOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => runCommand(() => navigate("/"))}>
            <Home className="mr-2 h-4 w-4" />
            <span>Home</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/gallery"))}>
            <Compass className="mr-2 h-4 w-4" />
            <span>Discover</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/shop"))}>
            <ShoppingBag className="mr-2 h-4 w-4" />
            <span>Shop</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/workshelf"))}>
            <FolderOpen className="mr-2 h-4 w-4" />
            <span>Workshelf</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/saved"))}>
            <Bookmark className="mr-2 h-4 w-4" />
            <span>Saved</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/profile"))}>
            <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => runCommand(() => setIsCreateClusterModalOpen(true))}>
            <Plus className="mr-2 h-4 w-4" />
            <span>Create Cluster</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/gallery"))}>
            <Search className="mr-2 h-4 w-4" />
            <span>Search muses</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setIsSettingsModalOpen(true))}>
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
