import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search as User, ArrowRight, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchMuses, useDebouncedMuseSearch, type MuseSearchResult } from "@/hooks/useMuseSearch";
import { useClickOutside } from "@/hooks/useClickOutside";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/contexts/AppContext";

export function ExploreSearch() {
    const [activeTab, setActiveTab] = useState<"muses" | "projects">("muses");
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<MuseSearchResult[]>([]); // Grid results
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);

    const searchContainerRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user, setIsLoginModalOpen } = useApp();

    const { results: dropdownResults, loading: dropdownLoading } = useDebouncedMuseSearch(query, {
        enabled: activeTab === "muses",
    });

    useClickOutside(searchContainerRef, useCallback(() => setShowDropdown(false), []));

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        if (activeTab === "projects") return;

        setShowDropdown(false); // Close dropdown on full search
        setLoading(true);
        setHasSearched(true);
        setResults([]);

        try {
            setResults(await searchMuses(query));
        } catch (error) {
            console.error("Full search error:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleProfileClick = (userId: string) => {
        if (!user) {
            setIsLoginModalOpen(true);
            return;
        }
        navigate(`/profile/${userId}`);
    };

    return (
        <div className="w-full relative" onClick={() => setShowDropdown(false)}>
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
                onClick={(e) => e.stopPropagation()} // Prevent close when clicking inside content
            >
                <div className="w-full mx-auto relative flex flex-col md:flex-row gap-4 items-center" ref={searchContainerRef}>
                    {/* Search Form - Left, takes remaining space */}
                    <form onSubmit={handleSearch} className="relative z-50 text-left flex-1 w-full order-2 md:order-1">
                        <Input
                            type="text"
                            placeholder={activeTab === "muses" ? "Search by muse name..." : "Search projects..."}
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                if (e.target.value.trim().length > 0) setShowDropdown(true);
                            }}
                            onFocus={() => {
                                if (query.trim().length > 0) setShowDropdown(true);
                            }}
                            className="pl-4 pr-10 h-9 md:h-10 py-1 text-sm md:text-base bg-secondary/50 border-border focus:bg-background transition-all w-full"
                            disabled={activeTab === "projects"}
                        />
                        <button
                            type="submit"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 hover:bg-secondary rounded-full transition-colors"
                            disabled={loading || activeTab === "projects"}
                        >
                            {loading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                            ) : (
                                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
                            )}
                        </button>

                        {/* Dropdown Results - Aligned with the search bar */}
                        <AnimatePresence>
                            {showDropdown && (query.trim().length > 0) && (
                                <motion.div
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -5 }}
                                    transition={{ duration: 0.15 }}
                                    className="absolute top-full left-0 right-0 mt-2 bg-background border border-border rounded-xl shadow-2xl z-[100] max-h-[300px] overflow-y-auto text-left"
                                >
                                    {dropdownLoading ? (
                                        <div className="p-4 text-center text-muted-foreground text-sm">Searching...</div>
                                    ) : dropdownResults.length > 0 ? (
                                        <div className="py-2">
                                            {dropdownResults.map((result) => (
                                                <button
                                                    key={result.id}
                                                    onClick={() => handleProfileClick(result.id)}
                                                    className="w-full px-4 py-2 flex items-center gap-3 hover:bg-secondary/50 transition-colors text-left"
                                                >
                                                    <div className="w-8 h-8 rounded-full overflow-hidden bg-secondary flex-shrink-0">
                                                        {result.photo_url ? (
                                                            <img src={result.photo_url} alt={result.muse_name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500 to-pink-500">
                                                                <User className="h-4 w-4 text-foreground" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span className="font-medium text-foreground truncate text-sm">{result.muse_name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-4 text-center text-muted-foreground text-sm">No results found</div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </form>

                    {/* Toggle Menu - Right, fixed width or auto */}
                    <div className="w-full md:w-auto order-1 md:order-2 flex-shrink-0">
                        <div className="grid grid-cols-2 bg-muted/30 rounded-xl h-9 md:h-10 items-center overflow-hidden p-0.5">
                            <button
                                onClick={() => {
                                    setActiveTab("muses");
                                    setQuery("");
                                    setResults([]);
                                    setHasSearched(false);
                                }}
                                className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeTab === "muses"
                                    ? "bg-foreground text-background shadow-sm rounded-md"
                                    : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-md"
                                    }`}
                            >
                                MUSES
                            </button>
                            <button
                                onClick={() => {
                                    setActiveTab("projects");
                                    setQuery("");
                                    setResults([]);
                                    setHasSearched(false);
                                }}
                                className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeTab === "projects"
                                    ? "bg-foreground text-background shadow-sm rounded-lg"
                                    : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg"
                                    }`}
                            >
                                PROJECTS
                            </button>
                        </div>
                    </div>
                </div>

                {/* Full Grid Results */}
                <div className="mt-8">
                    {activeTab === "projects" ? (
                        <div className="py-12 text-center">
                            <p className="text-xl text-muted-foreground mb-2">Project Search Coming Soon</p>
                            <p className="text-sm text-muted-foreground/60">We are building this feature to help you find amazing projects.</p>
                        </div>
                    ) : loading ? (
                        <div className="flex items-center justify-center py-12 text-muted-foreground">
                            Searching mesh.muses...
                        </div>
                    ) : hasSearched && results.length === 0 ? (
                        <div className="py-12 text-center">
                            <p className="text-xl text-muted-foreground mb-2">No muses found</p>
                            <p className="text-sm text-muted-foreground/60">Try searching for a different name</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {results.map((result, index) => (
                                <motion.div
                                    key={result.id}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: index * 0.05 }}
                                    onClick={() => handleProfileClick(result.id)}
                                    className="group relative bg-secondary/20 hover:bg-secondary/40 border border-foreground/5 rounded-xl p-4 cursor-pointer transition-all hover:scale-[1.02] hover:border-foreground/10"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 md:w-14 md:h-14 rounded-full overflow-hidden bg-secondary flex-shrink-0 border border-foreground/10">
                                            {result.photo_url ? (
                                                <img
                                                    src={result.photo_url}
                                                    alt={result.muse_name}
                                                    className="w-full h-full object-cover transition-transform group-hover:scale-110"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                                                    <User className="h-6 w-6 text-foreground/50" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-base md:text-lg font-bold text-foreground group-hover:text-primary transition-colors truncate">
                                                {result.muse_name}
                                            </h3>
                                            <p className="text-xs md:text-sm text-muted-foreground truncate">View Profile</p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
