import { motion } from "framer-motion";
import { CategoryTabs } from "@/components/shared/CategoryTabs";
import { ExploreSearch } from "@/components/search/ExploreSearch";
import { EmptyGridPlaceholder } from "@/components/shared/EmptyGridPlaceholder";
import { useApp } from "@/contexts/AppContext";

export default function Gallery() {
  const { user, setIsLoginModalOpen } = useApp();

  return (
    <div className="p-6 pb-20">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-light tracking-widest text-center uppercase mb-8">
          GALLERY
        </h1>
        <div className="mb-12 max-w-[1000px] mx-auto">
          <ExploreSearch />
        </div>
        <CategoryTabs />
      </motion.div>

      {/* Featured Section */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Trending Now</h2>
        </div>
        <EmptyGridPlaceholder count={6} />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
          <button className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200">
            Refresh
          </button>
        </div>
      </section>

      {/* Curated Collections */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Curated Collections</h2>
        </div>

        {/* Collection Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
          {["Minimal Aesthetics", "Bold Typography", "Dark Mode UI", "Absurdist Art", "Neon Dreams", "Glitch Theory"].map((title, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="group cursor-pointer"
            >
              <div className="aspect-[3/2] bg-secondary/50 rounded-lg border border-border mb-3 overflow-hidden p-1.5">
                <div className="w-full h-full bg-muted/20 rounded animate-pulse" />
              </div>
              <h3 className="font-medium group-hover:text-primary transition-colors">{title}</h3>
              <p className="text-sm text-muted-foreground">24 elements</p>
            </motion.div>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
          <button
            onClick={() => {
              if (user) {
                // Navigate to full gallery view
              } else {
                setIsLoginModalOpen(true);
              }
            }}
            className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200"
          >
            See all
          </button>
        </div>
      </section>

      {/* Popular This Week */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">Popular This Week</h2>
        </div>
        <EmptyGridPlaceholder count={6} />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
          <button
            onClick={() => {
              if (user) {
                // Navigate to full gallery view
              } else {
                setIsLoginModalOpen(true);
              }
            }}
            className="col-span-2 md:col-span-1 md:col-start-2 w-full bg-foreground text-background hover:bg-foreground/90 rounded-lg uppercase font-medium text-[14px] h-10 px-6 tracking-widest transition-colors shadow-lg hover:scale-105 transform duration-200"
          >
            See all
          </button>
        </div>
      </section>
    </div>
  );
}
