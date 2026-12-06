import { Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="shrink-0 w-[2rem] h-[2rem] lg:w-[2.25rem] lg:h-[2.25rem] rounded-full">
        <div className="w-[1.25rem] h-[1.25rem]" />
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="shrink-0 w-[2rem] h-[2rem] lg:w-[2.25rem] lg:h-[2.25rem] rounded-full bg-foreground/10 hover:bg-foreground/20 transition-all text-foreground"
    >
      {resolvedTheme === "dark" ? (
        <Sun className="w-[1rem] h-[1rem] lg:w-[1.25rem] lg:h-[1.25rem]" />
      ) : (
        <Moon className="w-[1rem] h-[1rem] lg:w-[1.25rem] lg:h-[1.25rem]" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}
