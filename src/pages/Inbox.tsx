import { useState, useEffect, useRef } from "react";
import { Search as SearchIcon, User, ArrowRight, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/contexts/AppContext";

interface Message {
    id: string;
    sender_name: string;
    photo_url: string | null;
}

export default function Inbox() {
    const [activeTab, setActiveTab] = useState<"messages" | "notifications">("messages");
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Message[]>([]);
    const [dropdownResults, setDropdownResults] = useState<Message[]>([]);
    const [loading, setLoading] = useState(false);
    const [dropdownLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);

    const searchContainerRef = useRef<HTMLDivElement>(null);
    const { user, setIsLoginModalOpen } = useApp();

    useEffect(() => {
        const timer = setTimeout(() => {
            if (query.trim().length > 0 && activeTab === "messages") {
                setDropdownResults([]);
                setShowDropdown(false);
            } else {
                setDropdownResults([]);
                setShowDropdown(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query, activeTab]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowDropdown(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        if (activeTab === "notifications") return;

        setShowDropdown(false);
        setLoading(true);
        setHasSearched(true);
        setResults([]);
        setLoading(false);
    };

    const handleMessageClick = (_messageId: string) => {
        if (!user) {
            setIsLoginModalOpen(true);
            return;
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground pb-20" onClick={() => setShowDropdown(false)}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-[1200px] mx-auto px-6 lg:px-10 pt-20 lg:pt-32 space-y-12"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="w-full mx-auto text-center relative" ref={searchContainerRef}>
                    <h1 className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-light tracking-widest text-center uppercase mb-8">
                        INBOX
                    </h1>

                    <div className="mb-8 w-full max-w-md mx-auto">
                        <div className="grid grid-cols-2 bg-muted/30 rounded-xl h-9 md:h-10 items-center overflow-hidden p-0.5">
                            <button
                                onClick={() => {
                                    setActiveTab("messages");
                                    setQuery("");
                                    setResults([]);
                                    setHasSearched(false);
                                }}
                                className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeTab === "messages"
                                    ? "bg-foreground text-background shadow-sm rounded-md"
                                    : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-md"
                                    }`}
                            >
                                MESSAGES
                            </button>
                            <button
                                onClick={() => {
                                    setActiveTab("notifications");
                                    setQuery("");
                                    setResults([]);
                                    setHasSearched(false);
                                }}
                                className={`relative h-full px-4 md:px-5 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap flex items-center justify-center ${activeTab === "notifications"
                                    ? "bg-foreground text-background shadow-sm rounded-md"
                                    : "text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-md"
                                    }`}
                            >
                                NOTIFICATIONS
                            </button>
                        </div>
                    </div>

                    <form onSubmit={handleSearch} className="relative z-50 text-left">
                        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder={activeTab === "messages" ? "Search messages..." : "Search notifications..."}
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                if (e.target.value.trim().length > 0) setShowDropdown(true);
                            }}
                            onFocus={() => {
                                if (query.trim().length > 0) setShowDropdown(true);
                            }}
                            className="pl-12 pr-12 py-6 text-lg bg-secondary/50 border-border focus:bg-background transition-all"
                            disabled={activeTab === "notifications"}
                        />
                        <button
                            type="submit"
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 hover:bg-secondary rounded-full transition-colors"
                            disabled={loading || activeTab === "notifications"}
                        >
                            {loading ? (
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                            ) : (
                                <ArrowRight className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                            )}
                        </button>
                    </form>

                    <AnimatePresence>
                        {showDropdown && query.trim().length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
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
                                                onClick={() => handleMessageClick(result.id)}
                                                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary/50 transition-colors text-left"
                                            >
                                                <div className="w-8 h-8 rounded-full overflow-hidden bg-secondary flex-shrink-0">
                                                    {result.photo_url ? (
                                                        <img src={result.photo_url} alt={result.sender_name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500 to-pink-500">
                                                            <User className="h-4 w-4 text-foreground" />
                                                        </div>
                                                    )}
                                                </div>
                                                <span className="font-medium text-foreground truncate">{result.sender_name}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-4 text-center text-muted-foreground text-sm">No results found</div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="mt-12">
                    {activeTab === "notifications" ? (
                        <div className="py-20 text-center">
                            <p className="text-xl text-muted-foreground mb-2">Notifications Coming Soon</p>
                            <p className="text-sm text-muted-foreground/60">We are building this feature to keep you updated.</p>
                        </div>
                    ) : loading ? (
                        <div className="flex items-center justify-center py-20 text-muted-foreground">
                            Searching mesh.muses...
                        </div>
                    ) : hasSearched && results.length === 0 ? (
                        <div className="py-20 text-center">
                            <p className="text-xl text-muted-foreground mb-2">No messages found</p>
                            <p className="text-sm text-muted-foreground/60">Try searching for a different term</p>
                        </div>
                    ) : (
                        <div className="py-20 text-center">
                            <p className="text-xl text-muted-foreground mb-2">Your inbox is empty</p>
                            <p className="text-sm text-muted-foreground/60">Messages will appear here</p>
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
