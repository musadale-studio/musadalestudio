import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, User } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useDebouncedMuseSearch } from "@/hooks/useMuseSearch";
import { useClickOutside } from "@/hooks/useClickOutside";
import { motion, AnimatePresence } from "framer-motion";

export function UserSearch() {
    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user, setIsLoginModalOpen } = useApp();
    const { results, loading } = useDebouncedMuseSearch(query);

    useClickOutside(searchRef, useCallback(() => setIsOpen(false), []));

    const handleResultClick = (userId: string) => {
        if (!user) {
            setIsOpen(false);
            setIsLoginModalOpen(true);
            return;
        }
        navigate(`/profile/${userId}`);
        setQuery("");
        setIsOpen(false);
    };

    return (
        <div ref={searchRef} className="relative w-full">
            {/* Search Input */}
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                    type="text"
                    placeholder="Search for muses..."
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setIsOpen(e.target.value.trim().length > 0);
                    }}
                    onFocus={() => query.trim().length > 0 && setIsOpen(true)}
                    className="w-full h-12 pl-12 pr-4 bg-secondary/50 border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
            </div>

            {/* Search Results Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-full mt-2 w-full bg-background border border-border rounded-lg shadow-2xl z-[100] max-h-[400px] overflow-y-auto"
                    >
                        {loading && (
                            <div className="p-4 text-center text-muted-foreground">
                                Searching...
                            </div>
                        )}

                        {!loading && results.length === 0 && query.trim().length > 0 && (
                            <div className="p-4 text-center text-muted-foreground">
                                No muses found
                            </div>
                        )}

                        {!loading && results.length > 0 && (
                            <div className="py-2">
                                {results.map((result) => (
                                    <button
                                        key={result.id}
                                        onClick={() => handleResultClick(result.id)}
                                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary/50 transition-colors text-left"
                                    >
                                        {/* Profile Photo */}
                                        <div className="w-10 h-10 rounded-full overflow-hidden bg-secondary flex-shrink-0">
                                            {result.photo_url ? (
                                                <img
                                                    src={result.photo_url}
                                                    alt={result.muse_name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500 to-pink-500">
                                                    <User className="h-5 w-5 text-foreground" />
                                                </div>
                                            )}
                                        </div>

                                        {/* Muse Name */}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-foreground truncate">
                                                {result.muse_name}
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
