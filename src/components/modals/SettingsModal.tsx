import { Moon, Sun, Monitor, User, Bell, Shield, CreditCard } from "lucide-react";
import { useTheme } from "next-themes";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function SettingsModal() {
  const { isSettingsModalOpen, setIsSettingsModalOpen } = useApp();
  const { resolvedTheme: theme, setTheme } = useTheme();

  return (
    <Dialog open={isSettingsModalOpen} onOpenChange={setIsSettingsModalOpen}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Settings</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Appearance */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Monitor className="h-5 w-5" />
              <h3 className="font-semibold">Appearance</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setTheme("dark")}
                className={`flex items-center gap-3 p-4 rounded-lg border transition-colors ${
                  theme === "dark"
                    ? "border-foreground bg-secondary"
                    : "border-border hover:border-muted-foreground"
                }`}
              >
                <Moon className="h-5 w-5" />
                <span className="font-medium">Dark</span>
              </button>
              <button
                onClick={() => setTheme("light")}
                className={`flex items-center gap-3 p-4 rounded-lg border transition-colors ${
                  theme === "light"
                    ? "border-foreground bg-secondary"
                    : "border-border hover:border-muted-foreground"
                }`}
              >
                <Sun className="h-5 w-5" />
                <span className="font-medium">Light</span>
              </button>
            </div>
          </div>

          <Separator />

          {/* Account */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5" />
              <h3 className="font-semibold">Account</h3>
              <span className="text-xs text-muted-foreground">(coming soon)</span>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Profile visibility</p>
                  <p className="text-sm text-muted-foreground">Make your profile public</p>
                </div>
                <Switch defaultChecked disabled />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Show saved elements</p>
                  <p className="text-sm text-muted-foreground">Display liked items on profile</p>
                </div>
                <Switch disabled />
              </div>
            </div>
          </div>

          <Separator />

          {/* Notifications */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              <h3 className="font-semibold">Notifications</h3>
              <span className="text-xs text-muted-foreground">(coming soon)</span>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Email notifications</p>
                  <p className="text-sm text-muted-foreground">Receive weekly digest</p>
                </div>
                <Switch defaultChecked disabled />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Push notifications</p>
                  <p className="text-sm text-muted-foreground">Get notified about new content</p>
                </div>
                <Switch disabled />
              </div>
            </div>
          </div>

          <Separator />

          {/* Privacy */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              <h3 className="font-semibold">Privacy</h3>
              <span className="text-xs text-muted-foreground">(coming soon)</span>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Analytics cookies</p>
                  <p className="text-sm text-muted-foreground">Help us improve the experience</p>
                </div>
                <Switch defaultChecked disabled />
              </div>
            </div>
          </div>

          <Separator />

          {/* Subscription */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              <h3 className="font-semibold">Subscription</h3>
              <span className="text-xs text-muted-foreground">(coming soon)</span>
            </div>
            
            <div className="p-4 rounded-lg bg-secondary border border-border">
              <p className="font-medium">Free Plan</p>
              <p className="text-sm text-muted-foreground mt-1">
                Upgrade to Pro for unlimited clusters and features
              </p>
              <Button className="mt-3" size="sm" disabled>
                Upgrade to Pro
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
