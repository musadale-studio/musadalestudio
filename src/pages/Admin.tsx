import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LayoutDashboard, Settings, BarChart3, Palette, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { AdminUnlock } from "@/components/admin/AdminUnlock";
import { AdminSecurity } from "@/components/admin/AdminSecurity";
import { getAdminGateState, type AdminGateState } from "@/lib/adminMfa";

type AdminTab = "edit-view" | "database-metrics" | "color-theme" | "settings";

export default function Admin() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<AdminTab>("edit-view");
    const [gate, setGate] = useState<AdminGateState | null>(null);

    // Access = an admin account (profiles.is_admin) AND a session verified with a
    // passkey / authenticator app (aal2). The database enforces the same rule in
    // public.is_admin() for every admin-only write; this page only drives the UI.
    const refreshGate = useCallback(async () => {
        try {
            setGate(await getAdminGateState());
        } catch (error) {
            console.error("Error checking admin access:", error);
            setGate({ kind: "not-admin" });
        }
    }, []);

    useEffect(() => {
        refreshGate();
    }, [refreshGate]);

    useEffect(() => {
        if (gate?.kind === "signed-out") {
            toast.error("Please log in first");
            navigate("/");
        } else if (gate?.kind === "not-admin") {
            navigate("/404");
        }
    }, [gate, navigate]);

    if (!gate || gate.kind === "signed-out" || gate.kind === "not-admin") {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <Card className="w-full max-w-md border-border/50 bg-background/95 backdrop-blur">
                    <CardContent className="pt-6">
                        <p className="text-center text-muted-foreground">Verifying access...</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (gate.kind === "needs-enrollment") {
        return <AdminUnlock mode="enroll" onUnlocked={refreshGate} />;
    }

    if (gate.kind === "needs-verification") {
        return <AdminUnlock mode="verify" factors={gate.factors} onUnlocked={refreshGate} />;
    }

    return (
        <div className="min-h-screen bg-background flex">
            {/* Sidebar */}
            <aside className="w-64 border-r border-border bg-card/30 hidden md:block relative">
                <div className="p-6">
                    <h1 className="text-xl font-bold tracking-tight mb-8">mesh.admin</h1>
                    <nav className="space-y-2">
                        <Button
                            variant="ghost"
                            className={`w-full justify-start gap-2 ${activeTab === 'edit-view' ? 'bg-secondary/50' : ''}`}
                            onClick={() => setActiveTab('edit-view')}
                        >
                            <LayoutDashboard className="h-4 w-4" />
                            Edit View
                        </Button>
                        <Button
                            variant="ghost"
                            className={`w-full justify-start gap-2 ${activeTab === 'database-metrics' ? 'bg-secondary/50' : ''}`}
                            onClick={() => setActiveTab('database-metrics')}
                        >
                            <BarChart3 className="h-4 w-4" />
                            Database Metrics
                        </Button>
                        <Button
                            variant="ghost"
                            className={`w-full justify-start gap-2 ${activeTab === 'color-theme' ? 'bg-secondary/50' : ''}`}
                            onClick={() => setActiveTab('color-theme')}
                        >
                            <Palette className="h-4 w-4" />
                            Color Theme
                        </Button>
                        <Button
                            variant="ghost"
                            className={`w-full justify-start gap-2 ${activeTab === 'settings' ? 'bg-secondary/50' : ''}`}
                            onClick={() => setActiveTab('settings')}
                        >
                            <Settings className="h-4 w-4" />
                            Settings
                        </Button>
                        <div className="pt-4 mt-4 border-t border-border">
                            <Button
                                variant="ghost"
                                className="w-full justify-start gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                onClick={() => navigate("/")}
                            >
                                <LogOut className="h-4 w-4" />
                                Exit Admin
                            </Button>
                        </div>
                    </nav>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 pb-20 overflow-y-auto">
                <div className="max-w-5xl mx-auto">
                    <header className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-3xl font-bold tracking-tight">
                                {activeTab === 'edit-view' && "Edit View"}
                                {activeTab === 'database-metrics' && "Database Metrics"}
                                {activeTab === 'color-theme' && "Color Theme"}
                                {activeTab === 'settings' && "Settings"}
                            </h2>
                            <p className="text-muted-foreground mt-1">
                                {activeTab === 'edit-view' && "Manage and edit website content hierarchy."}
                                {activeTab === 'database-metrics' && "Platform performance insights and metrics."}
                                {activeTab === 'color-theme' && "Coming soon."}
                                {activeTab === 'settings' && "Security for the admin panel."}
                            </p>
                        </div>
                    </header>

                    {activeTab === 'edit-view' && (
                        <div className="space-y-6">
                            {/* Content cleared as per instructions */}
                            <div className="p-12 text-center rounded-xl border-2 border-dashed border-border/50 bg-secondary/10">
                                <p className="text-muted-foreground">Edit View is currently disabled.</p>
                            </div>
                        </div>
                    )}

                    {activeTab === 'settings' && <AdminSecurity factors={gate.factors} onChanged={refreshGate} />}

                    {activeTab === 'database-metrics' && (
                        <div className="space-y-6">
                            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                                <Card className="bg-card/50 border-border/50">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">--</div>
                                    </CardContent>
                                </Card>
                                {/* Other metric cards... */}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
