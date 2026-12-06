import { motion } from "framer-motion";
import { Bookmark, Clock, Heart } from "lucide-react";
import { EmptyGridPlaceholder } from "@/components/shared/EmptyGridPlaceholder";

const tabs = [
  { id: "all", label: "All Saved", icon: Bookmark },
  { id: "recent", label: "Recent", icon: Clock },
  { id: "liked", label: "Liked", icon: Heart },
];

export default function Saved() {
  return (
    <div className="p-6 pb-20">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-light tracking-widest text-center uppercase mb-8">Saved</h1>
        <p className="text-muted-foreground">
          Your bookmarked inspiration all in one place
        </p>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {tabs.map((tab, i) => {
          const Icon = tab.icon;
          return (
            <motion.div
              key={tab.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 rounded-lg bg-secondary/50 border border-border cursor-pointer hover:border-muted-foreground/50 transition-colors"
            >
              <Icon className="h-5 w-5 text-muted-foreground mb-2" />
              <p className="text-2xl font-bold">--</p>
              <p className="text-sm text-muted-foreground">{tab.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Content */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">All Saved Items</h2>
          <button className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Manage
          </button>
        </div>

        {/* Empty State or Grid */}
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
            <Bookmark className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="font-semibold mb-2">No saved items yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Start exploring and save elements to your collection by clicking the bookmark icon
          </p>
        </div>

        {/* Placeholder grid (hidden by default, shown when there are items) */}
        <div className="hidden">
          <EmptyGridPlaceholder count={12} />
        </div>
      </section>
    </div>
  );
}
