import { useState } from "react";
import { motion } from "framer-motion";
import { Filter, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const categories = ["All", "Templates", "Icons", "Fonts", "Graphics", "3D Assets", "UI Kits"];
const sortOptions = ["Featured", "Newest", "Price: Low to High", "Price: High to Low", "Most Popular"];

export default function Shop() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortBy, setSortBy] = useState("Featured");

  return (
    <div className="p-6 pb-20">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-light tracking-widest text-center uppercase mb-8">Shop</h1>
        <p className="text-muted-foreground">
          Premium design resources curated by creators
        </p>
      </motion.div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-4 mb-6 pb-4 border-b border-border">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${activeCategory === category
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Sort Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Filter className="h-4 w-4" />
              {sortBy}
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {sortOptions.map((option) => (
              <DropdownMenuItem
                key={option}
                onClick={() => setSortBy(option)}
              >
                {option}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Featured Banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mb-8"
      >
        <div className="relative aspect-[3/1] bg-gradient-to-r from-purple-900/50 to-pink-900/50 rounded-xl border border-border overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">Featured Collection</p>
              <h2 className="text-2xl font-bold mb-3">Premium UI Kit Bundle</h2>
              <Button>Shop Now</Button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Products Grid */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base md:text-lg lg:text-xl xl:text-2xl font-semibold">All Products</h2>
          <p className="text-sm text-muted-foreground">128 items</p>
        </div>

        {/* Product Cards Placeholder */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="group cursor-pointer"
            >
              <div className="aspect-square bg-secondary/50 rounded-lg border border-border mb-3 overflow-hidden group-hover:border-muted-foreground/50 transition-colors">
                <div className="w-full h-full animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="h-4 w-3/4 bg-secondary rounded animate-pulse" />
                <div className="h-3 w-1/2 bg-secondary rounded animate-pulse" />
                <div className="h-4 w-1/4 bg-secondary rounded animate-pulse mt-2" />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Load More */}
      <div className="flex justify-center">
        <Button variant="outline" size="lg">
          Load More
        </Button>
      </div>
    </div>
  );
}
