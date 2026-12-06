import { motion } from "framer-motion";
import { Users, UserPlus, Box, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Requirement } from "@/lib/projects";

interface ProjectCrewProps {
    crewRequirements: Requirement[];
    resourceRequirements: Requirement[];
}

export function ProjectCrew({ crewRequirements, resourceRequirements }: ProjectCrewProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-12 pb-12"
        >
            {/* Main Crew Section */}
            <section>
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-base md:text-lg lg:text-xl font-semibold flex items-center gap-2 tracking-tight">
                        <Users className="h-5 w-5 text-primary" />
                        Current Crew
                    </h2>
                    <Button size="sm" variant="outline" className="gap-2 rounded-xl border-foreground/20 hover:bg-foreground/5 transition-all">
                        <UserPlus className="h-4 w-4" />
                        Add Member
                    </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1].map((i) => (
                        <div key={i} className="p-5 rounded-2xl border-2 border-border/60 bg-background flex items-center gap-4 hover:border-primary/30 transition-all group">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                                <Users className="h-6 w-6 text-primary/60" />
                            </div>
                            <div>
                                <p className="font-semibold text-sm">You (Owner)</p>
                                <p className="text-[10px] uppercase tracking-widest text-muted-foreground/50 font-bold">Lead Creator</p>
                            </div>
                        </div>
                    ))}

                    {/* Placeholder for inviting others */}
                    <button className="p-5 rounded-2xl border-2 border-dashed border-border/40 bg-foreground/[0.02] flex items-center justify-center gap-3 text-muted-foreground/40 hover:border-primary/50 hover:text-muted-foreground transition-all">
                        <UserPlus className="h-5 w-5" />
                        <span className="text-xs font-medium">Invite Muses</span>
                    </button>
                </div>
            </section>

            {/* Requirements Bento Grid */}
            <section className="space-y-6">
                <div className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-yellow-400" />
                    <h2 className="text-base md:text-lg lg:text-xl font-semibold tracking-tight">Project Requirements</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Crew Requirements Display */}
                    <div className="flex flex-col gap-6 rounded-2xl border-2 border-border/60 bg-background p-6 shadow-xl shadow-blue-500/5">
                        {/* Crew Required */}
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                <Users className="h-4 w-4 text-muted-foreground/50" />
                                <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Crew Required</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {crewRequirements.filter(req => !req.done).length === 0 ? (
                                    <p className="text-xs text-muted-foreground/30 italic py-2">No specific roles currently required.</p>
                                ) : (
                                    crewRequirements.filter(req => !req.done).map(req => (
                                        <div key={req.id} className="py-1.5 px-3 rounded-full bg-foreground/5 border border-foreground/10 text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
                                            {req.text}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Crew Onboarded */}
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                <Users className="h-4 w-4 text-blue-400" />
                                <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Crew Onboarded</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {crewRequirements.filter(req => req.done).length === 0 ? (
                                    <p className="text-xs text-muted-foreground/30 italic py-2">No roles onboarded yet.</p>
                                ) : (
                                    crewRequirements.filter(req => req.done).map(req => (
                                        <div key={req.id} className="py-1.5 px-3 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-100 text-[10px] font-medium uppercase tracking-wider">
                                            {req.text}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Resources Requirements Display */}
                    <div className="flex flex-col gap-6 rounded-2xl border-2 border-border/60 bg-background p-6 shadow-xl shadow-purple-500/5">
                        {/* Resources Required */}
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                <Box className="h-4 w-4 text-muted-foreground/50" />
                                <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Resources Required</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {resourceRequirements.filter(req => !req.done).length === 0 ? (
                                    <p className="text-xs text-muted-foreground/30 italic py-2">No specific resources currently required.</p>
                                ) : (
                                    resourceRequirements.filter(req => !req.done).map(req => (
                                        <div key={req.id} className="py-1.5 px-3 rounded-full bg-foreground/5 border border-foreground/10 text-muted-foreground text-[10px] font-medium uppercase tracking-wider">
                                            {req.text}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Resources Available */}
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-2 border-b border-foreground/5 pb-2">
                                <Box className="h-4 w-4 text-purple-400" />
                                <span className="text-xs uppercase tracking-widest text-muted-foreground/50 font-bold">Resources Available</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {resourceRequirements.filter(req => req.done).length === 0 ? (
                                    <p className="text-xs text-muted-foreground/30 italic py-2">No required resources available yet.</p>
                                ) : (
                                    resourceRequirements.filter(req => req.done).map(req => (
                                        <div key={req.id} className="py-1.5 px-3 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-100 text-[10px] font-medium uppercase tracking-wider">
                                            {req.text}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Bottom CTA */}
            <section className="pt-6">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    <button className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200">
                        View Crew Requests
                    </button>
                </div>
            </section>
        </motion.div>
    );
}
