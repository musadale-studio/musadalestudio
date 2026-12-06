import { motion } from "framer-motion";

/** Animated skeleton grid shown while content loads or when a section is empty. */
export function EmptyGridPlaceholder({ 
  count = 12, 
  className = "grid grid-cols-2 md:grid-cols-3 gap-6",
  imageAspectRatioClassName = "responsive-column-height-square"
}: { 
  count?: number; 
  className?: string; 
  imageAspectRatioClassName?: string;
}) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="flex flex-col"
        >
          <div
            className={`bg-secondary/50 rounded-lg border border-border aspect-[3/2] ${imageAspectRatioClassName} p-1.5 mb-2 overflow-hidden`}
          >
            <div className="w-full h-full bg-muted/20 rounded animate-pulse" />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="h-4 bg-muted/20 rounded w-3/4 animate-pulse" />
            <div className="h-3 bg-muted/20 rounded w-1/2 animate-pulse" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
