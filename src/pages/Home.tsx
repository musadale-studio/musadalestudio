import { motion } from "framer-motion";
import { UserSearch } from "@/components/search/UserSearch";
import { EmptyGridPlaceholder } from "@/components/shared/EmptyGridPlaceholder";
import { useCMS } from "@/hooks/useCMS";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";

export default function Home() {
  const { sections, loading } = useCMS("home");
  const navigate = useNavigate();
  const { user, setIsLoginModalOpen } = useApp();

  return (
    <div className="p-[24px] pb-20 max-w-[2000px] mx-auto min-h-screen">
      {/* Hero Section */}
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 mb-[48px]">
        {/* Search Bar at top */}
        <div className="mb-[40px] lg:mb-[60px] lg:w-1/2">
          <UserSearch />
        </div>

        {/* Title + Body Grid (Replicating About Page Pattern) */}
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          {/* Left Side: Title Badge + Title */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-1"
          >
            <h2 className="text-xs md:text-sm font-medium tracking-widest uppercase text-muted-foreground mb-4">A Studio</h2>
            <h1 className="text-4xl md:text-5xl lg:text-6xl xl:text-8xl font-normal tracking-tight text-foreground flex flex-col gap-y-2">
              <span>Thinking</span>
              <span>about</span>
              <span>filmmaking?</span>
            </h1>
          </motion.div>

          {/* Right Side: Body Text + CTA Button */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-1 space-y-8"
          >
            <p className="text-lg md:text-xl lg:text-2xl font-light italic text-muted-foreground leading-relaxed">
              <span className="font-bold text-foreground not-italic">mesh.muses</span> is a studio that brings creators across diverse creative mediums together to find collaborators, work on projects, and turn unfinished ideas into something real.
            </p>
            <button
              onClick={() => navigate("/about")}
              className="w-full lg:w-auto bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[0.875rem] h-[2.5rem] px-[1.5rem] tracking-widest transition-all active:scale-95 shadow-sm"
            >
              KNOW MORE OF THE STUDIO
            </button>
          </motion.div>
        </div>

        {/* Decorative Line */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="w-16 h-2 bg-foreground rounded-full mt-12 origin-left"
        />

        {/* Image Placeholder - Moved below */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-[24px] lg:mt-[40px]"
        >
          <div className="aspect-[48/7] w-full rounded-xl bg-secondary/20 border border-border/50 flex items-center justify-center overflow-hidden">
            {/* Image Placeholder */}
          </div>
        </motion.div>
      </div>

      {/* Main Content Areas - Below Hero */}
      <div className="max-w-[1600px] mx-auto space-y-[48px]">
        {/* Dynamic CMS Sections */}
        {!loading && sections.map((section) => (
          <section
            key={section.id}
            className={`space-y-6 transition-all duration-500 w-full ${section.alignment === 'center' ? 'max-w-4xl mx-auto text-center' :
              section.alignment === 'right' ? 'lg:max-w-[75%] ml-auto text-right' :
                'lg:max-w-[75%]'
              }`}
          >
            <div
              className={`text-xl md:text-2xl lg:text-3xl xl:text-5xl font-normal uppercase tracking-wider prose dark:prose-invert max-w-none [&_h1]:text-foreground [&_h2]:text-foreground [&_p]:text-foreground ${section.alignment === 'center' ? '[&_*]:mx-auto' :
                section.alignment === 'right' ? '[&_*]:ml-auto' : ''
                }`}
              dangerouslySetInnerHTML={{ __html: section.title }}
            />

            <div
              className="text-muted-foreground text-[16px] lg:text-lg whitespace-pre-wrap prose dark:prose-invert max-w-none [&_strong]:text-foreground [&_b]:text-foreground"
              dangerouslySetInnerHTML={{ __html: section.content }}
            />

            {section.image_urls && section.image_urls.length > 0 && (
              <div
                className={`grid grid-cols-2 md:grid-cols-3 gap-6 ${section.alignment === 'center' ? 'justify-items-center' :
                  section.alignment === 'right' ? 'justify-items-end' : ''
                  }`}
              >
                {section.image_urls.slice(0, 6).map((url, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="aspect-[3/2] w-full rounded-lg overflow-hidden border border-border bg-secondary/10 group cursor-pointer responsive-column-height-tall p-1.5"
                  >
                    <div className="w-full h-full rounded overflow-hidden">
                      <img
                        src={url}
                        alt={`Gallery item ${idx}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
            {!section.image_urls?.length && <EmptyGridPlaceholder count={4} imageAspectRatioClassName="responsive-column-height-tall" />}
          </section>
        ))}

        {/* For You Section */}
        <section>
          <div className="flex items-center justify-between mb-[20px]">
            <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-normal uppercase tracking-wider">
              <span className="text-foreground">GALLERY — </span>
              <span className="text-muted-foreground">VIEW OTHERS' MASTERPIECES</span>
            </h2>
          </div>
          <EmptyGridPlaceholder count={6} imageAspectRatioClassName="responsive-column-height-tall" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
            <button
              onClick={() => {
                if (user) {
                  navigate("/gallery");
                } else {
                  setIsLoginModalOpen(true);
                }
              }}
              className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-all shadow-lg active:scale-95 duration-200"
            >
              See all
            </button>
          </div>
        </section>

        {/* Selected by mesh.muses */}
        <section>
          <div className="flex items-center justify-between mb-[20px]">
            <div className="flex items-center gap-[10px]">
              <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Selected by mesh.muses</h2>
              <span className="px-[10px] py-[2.5px] text-[10px] md:text-xs font-medium bg-secondary rounded-full">
                New
              </span>
            </div>
          </div>
          <EmptyGridPlaceholder count={6} imageAspectRatioClassName="responsive-column-height-tall" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
            <button
              onClick={() => {
                if (user) {
                  // Navigate to full view
                } else {
                  setIsLoginModalOpen(true);
                }
              }}
              className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-all shadow-lg active:scale-95 duration-200"
            >
              See all
            </button>
          </div>
        </section>

        {/* Recently Viewed */}
        <section>
          <div className="flex items-center justify-between mb-[20px]">
            <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Recently Viewed</h2>
          </div>
          <EmptyGridPlaceholder count={6} imageAspectRatioClassName="responsive-column-height-tall" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
            <button
              onClick={() => {
                if (user) {
                  // Navigate to full view
                } else {
                  setIsLoginModalOpen(true);
                }
              }}
              className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-all shadow-lg active:scale-95 duration-200"
            >
              See all
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
