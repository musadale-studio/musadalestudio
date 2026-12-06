import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";

export default function About() {
    const navigate = useNavigate();
    const { user, setIsLoginModalOpen } = useApp();

    const fadeInUp = {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.6 }
    };

    const staggerContainer = {
        animate: {
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground selection:bg-mmuses-glow selection:text-white pb-20">
            {/* HERO SECTION */}
            <motion.section
                initial="initial"
                animate="animate"
                variants={fadeInUp}
                className="pt-16 lg:pt-24 pb-12 lg:pb-20 overflow-hidden"
            >
                <div className="w-full flex flex-col xl:flex-row items-center gap-12 xl:gap-0">
                    {/* Text Side - Aligns with standard 1200px grid left side */}
                    <div className="xl:flex-1 w-full flex justify-end">
                        <div className="w-full max-w-[1200px] mx-auto px-6 lg:px-10 flex flex-col justify-start">
                            <div className="max-w-3xl">
                                <h1 className="text-[5rem] md:text-[4.5rem] lg:text-[6.5rem] xl:text-[6rem] font-normal tracking-tight leading-[0.8] mb-6 md:mb-8 xl:mb-12 max-w-5xl font-normal transition-all duration-300">
                                    Ideas don’t fail. <br />
                                    <span className="text-muted-foreground">They gather.</span>
                                </h1>
                                <br />
                                <p className="text-base md:text-lg xl:text-2xl [@media(max-aspect-ratio:4/3)]:text-xl [@media(max-aspect-ratio:1/1)]:text-2xl text-muted-foreground max-w-2xl leading-relaxed font-light italic transition-all duration-300">
                                    mesh.muses is built for creators who believe that art happens together — not alone, not rushed, and not for algorithms.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Image Placeholder - Bleeds to right edge */}
                    <motion.div
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2, duration: 0.8 }}
                        className="w-full xl:w-[700px] shrink-0"
                    >
                        <div className="aspect-[21/9] xl:aspect-[3/2] w-full rounded-l-none xl:rounded-l-[20px] bg-muted/5 border-y xl:border-l border-border/20 flex items-center justify-center relative overflow-hidden group transition-all duration-700 hover:border-foreground/20 hover:bg-muted/10">
                            <div className="absolute inset-0 bg-gradient-to-br from-mmuses-glow/5 to-transparent opacity-30 group-hover:opacity-50 transition-opacity duration-700" />
                            <div className="relative z-10 text-center space-y-4">
                                <div className="w-12 h-12 rounded-xl bg-foreground/5 mx-auto flex items-center justify-center border border-foreground/10 group-hover:scale-110 group-hover:rotate-3 transition-all duration-700">
                                    <div className="w-6 h-6 border-2 border-dashed border-foreground/20 rounded" />
                                </div>
                                <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground/60 transition-colors duration-700 group-hover:text-muted-foreground">visual concepts</span>
                            </div>

                            {/* Subtle scanline effect */}
                            <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
                        </div>
                    </motion.div>
                </div>
            </motion.section>

            {/* WHAT IS MESH.MUSES? */}
            <section className="bg-muted/5 py-12 lg:py-20">
                <div className="max-w-[1200px] mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-10">
                    <motion.div
                        initial="initial"
                        whileInView="animate"
                        viewport={{ once: true }}
                        variants={fadeInUp}
                        className="lg:col-span-5"
                    >
                        <h2 className="text-xs md:text-sm font-medium tracking-widest uppercase text-muted-foreground mb-4">The Studio</h2>
                        <h3 className="text-2xl md:text-3xl lg:text-5xl font-normal leading-tight">
                            A creative studio <br /> on the internet.
                        </h3>
                    </motion.div>
                    <motion.div
                        initial="initial"
                        whileInView="animate"
                        viewport={{ once: true }}
                        variants={fadeInUp}
                        className="lg:col-span-7 space-y-6 text-lg md:text-xl font-light leading-relaxed text-muted-foreground"
                    >
                        <p>
                            It’s a place where people working across <span onClick={() => {
                                if (user) navigate("/gallery");
                                else setIsLoginModalOpen(true);
                            }} className="text-foreground underline italic hover:not-italic transition-all duration-200 cursor-pointer">diverse creative mediums</span> come together — not to generate work, but to actually make it.
                        </p>
                        <p>
                            Ideas start here, then grow through planning, collaboration, and shared effort. You can shape a project, find the right crew, be part of someone else’s, work through the process together, and eventually share what you’ve made.
                        </p>
                        <p>
                            Along the way, you’ll meet people like yourself, people who inspire you, and people who need what you bring.
                        </p>
                        <p className="text-foreground font-normal">
                            All your creative projects stay in <strong>one place</strong> — connected, ongoing, and easy to return to.
                        </p>
                    </motion.div>

                    {/* Refined Statements */}
                    <div className="lg:col-span-12 flex flex-col gap-12 mt-12 px-2">
                        <motion.div
                            initial={{ opacity: 0, x: -100 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: false, amount: 0.2 }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="w-full flex justify-start"
                        >
                            <div className="max-w-4xl border-l-[4px] border-muted-foreground pl-6 py-2">
                                <p className="text-xl md:text-2xl font-normal uppercase leading-relaxed text-muted-foreground">
                                    But hey — if one idea doesn’t come together, <br />
                                    there’s always another idea waiting. <br />
                                    Make it happen.
                                </p>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 100 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: false, amount: 0.2 }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="w-full flex justify-end"
                        >
                            <div className="max-w-4xl border-r-[4px] border-muted-foreground pr-6 py-2 text-right">
                                <p className="text-xl md:text-2xl font-normal uppercase leading-relaxed text-muted-foreground">
                                    And oh! you might be exactly what another idea needs — <br />
                                    if not today, then maybe tomorrow.
                                </p>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* BREAKING DOWN "mesh.muses" */}
            <motion.section
                initial="initial"
                whileInView="animate"
                viewport={{ once: true }}
                variants={staggerContainer}
                className="py-12 lg:py-20"
            >
                <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                        {/* Card One */}
                        <motion.div variants={fadeInUp}>
                            <Card className="h-full bg-card/50 border-border/50 hover:border-mmuses-glow/30 transition-colors duration-500">
                                <CardHeader>
                                    <CardTitle className="text-3xl font-normal font-serif italic lowercase">muses</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-lg text-muted-foreground leading-relaxed">
                                        In Greek mythology, <strong className="text-foreground">Muses</strong> (Μοῦσαι) were inspirational goddesses of literature, science, and the arts — the source of creative inspiration.
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>

                        {/* Card Two */}
                        <motion.div variants={fadeInUp}>
                            <Card className="h-full bg-card/50 border-border/50 hover:border-mmuses-glow/30 transition-colors duration-500 flex flex-col justify-center">
                                <CardHeader>
                                    <CardTitle className="text-3xl font-normal font-serif italic lowercase">mesh</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-lg text-muted-foreground leading-relaxed">
                                        A weave of people, ideas, skills, and moments. <br />
                                        <span className="text-foreground block mt-2">Together: A mesh of muses.</span>
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    {/* Info Strip */}
                    <motion.div
                        variants={fadeInUp}
                        className="w-full bg-foreground text-background rounded-lg py-5 px-6 md:px-8 flex flex-col md:flex-row items-start md:gap-6 text-left"
                    >
                        <span className="font-bold whitespace-nowrap text-lg md:text-xl">FUN FACT</span>
                        <p className="text-lg md:text-xl font-light leading-snug">
                            Every logged-in creator on mesh.muses is called a Muse — part of a growing family of creative inspiration, or sometimes, someone else’s inspiration to begin creating.
                        </p>
                    </motion.div>
                </div>
            </motion.section>

            {/* HOW IT WORKS */}
            <section className="bg-muted/5 py-12 lg:py-20">
                <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: false }}
                        transition={{ duration: 0.6 }}
                        className="mb-12"
                    >
                        <h3 className="text-2xl md:text-3xl lg:text-5xl font-normal">How it works</h3>
                    </motion.div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[
                            "Shape ideas, sketch concepts, and organize your creative thoughts.",
                            "Put out a call — find collaborators who resonate with your vision.",
                            "Work together. Experiment. Build. Iterate.",
                            "Share the finished work — and the process behind it.",
                            "Explore other Muses’ finished projects and expand your interests.",
                            "Keep all your creative projects in your Workshelf."
                        ].map((text, i) => {
                            const isRow1 = i < 3;
                            return (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: isRow1 ? -100 : 100 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    viewport={{ once: false, amount: 0.1 }}
                                    transition={{ duration: 0.8, delay: (i % 3) * 0.1, ease: "easeOut" }}
                                    className="h-full group"
                                >
                                    <Card className="h-full bg-card/30 border-border/40 overflow-hidden relative transition-all duration-500 hover:border-foreground/20">
                                        <div className="absolute inset-0 bg-foreground translate-x-[-101%] group-hover:translate-x-0 transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]" />
                                        <CardContent className="p-8 flex items-start h-full relative z-10 transition-all duration-500 group-hover:text-background">
                                            <p className="text-lg font-light leading-relaxed group-hover:font-bold transition-all duration-500">{text}</p>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            );
                        })}

                        {/* Card 7 - Special Styling */}
                        <motion.div
                            initial={{ opacity: 0, y: 50 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: false, amount: 0.1 }}
                            transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
                            className="h-full md:col-span-2 lg:col-span-3 group"
                        >
                            <Card className="h-full bg-gradient-to-br from-secondary/20 to-mmuses-glow/5 border-border/40 overflow-hidden relative transition-all duration-500 hover:border-foreground/20">
                                <div className="absolute inset-0 bg-foreground translate-x-[-101%] group-hover:translate-x-0 transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]" />
                                <CardContent className="p-8 flex items-center justify-center h-full text-center relative z-10 transition-all duration-500 group-hover:text-background">
                                    <p className="text-lg font-light leading-relaxed group-hover:font-bold transition-all duration-500">
                                        Or wake up one weekend and decide to join hands with other creators on their project!
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>
                    </div>

                    <motion.p
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.5 }}
                        className="text-center text-muted-foreground mt-12 text-lg italic"
                    >
                        Start anywhere. <br />
                        You’ll probably find yourself coming back — and starting again.
                    </motion.p>
                </div>
            </section>

            {/* SO WHY MESH.MUSES? */}
            <motion.section
                initial="initial"
                whileInView="animate"
                viewport={{ once: true }}
                variants={fadeInUp}
                className="py-12 lg:py-20"
            >
                <div className="max-w-[1200px] mx-auto px-6 lg:px-10 max-w-4xl text-left">
                    <h2 className="text-2xl md:text-3xl lg:text-5xl font-normal mb-8 leading-tight">
                        So why mesh.muses?
                    </h2>
                    <div className="space-y-6 text-xl md:text-2xl font-light leading-relaxed text-muted-foreground">
                        <p>
                            Creative platforms often focus on visibility, <br />
                            mesh.muses focuses on <strong className="text-foreground font-normal">connection</strong>.
                        </p>
                        <p>
                            It’s not about chasing reach.
                        </p>
                        <p>
                            It’s about finding people who think like you, inspire you, and help bring to life that one idea sitting quietly in the back of your mind.
                        </p>
                    </div>
                </div>
            </motion.section>

            {/* BE THE NICHE */}
            <motion.section
                initial="initial"
                whileInView="animate"
                viewport={{ once: true }}
                variants={fadeInUp}
                className="bg-muted/5 py-12 lg:py-20 flex flex-col items-center justify-center text-center"
            >
                <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
                    <p className="text-4xl md:text-3xl text-muted-foreground mb-4">Find your niche?</p>
                    <p className="text-4xl md:text-3xl font-medium mb-4 text-muted-foreground">No.</p>
                    <p className="text-7xl md:text-6xl lg:text-9xl font-bold tracking-tighter text-foreground">
                        Be the niche.
                    </p>
                </div>
            </motion.section>

            {/* CTA SECTION */}
            <motion.section
                initial="initial"
                whileInView="animate"
                viewport={{ once: true }}
                variants={fadeInUp}
                className="py-12 lg:py-20 text-center"
            >
                <div className="max-w-3xl mx-auto px-6 lg:px-10">
                    <h2 className="text-2xl md:text-4xl font-normal mb-6">Join the studio.</h2>
                    <p className="text-xl text-muted-foreground font-light mb-10">
                        Whether you’re starting something new or looking to join hands — <br className="hidden md:block" />
                        there’s a place for you here.
                    </p>
                    <Button
                        size="lg"
                        className="rounded-lg uppercase font-medium tracking-widest bg-foreground text-background hover:bg-foreground/90 transition-all duration-300 hover:scale-105 px-8 py-6 text-lg"
                        onClick={() => {
                            if (user) navigate('/workshelf');
                            else setIsLoginModalOpen(true);
                        }}
                    >
                        Start your project
                    </Button>
                </div>
            </motion.section>
        </div>
    );
}
