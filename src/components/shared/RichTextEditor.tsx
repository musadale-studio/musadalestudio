import React, { useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Bold, Italic, Underline, List, ListOrdered } from "lucide-react";

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    seamless?: boolean;
}

export function RichTextEditor({ value, onChange, placeholder, seamless }: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const lastValueRef = useRef(value);
    const savedRangeRef = useRef<Range | null>(null);
    const isInternalUpdateRef = useRef(false);
    const isInteractingRef = useRef(false);
    const checkIsEmpty = (val: string) => {
        if (!val) return true;
        const textOnly = val.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, '').trim();
        const hasImg = val.includes('<img');
        return textOnly === '' && !hasImg;
    };
    
    const [isEmpty, setIsEmpty] = React.useState(checkIsEmpty(value));
    const [activeType, setActiveType] = React.useState("3");

    // Sync content with external updates
    useEffect(() => {
        const editor = editorRef.current;
        if (!editor) return;

        let nextValue = value;
        if (checkIsEmpty(nextValue)) {
            nextValue = "<div><br></div>";
        }

        // Initialize or update if external value differs from last known value
        if (nextValue !== lastValueRef.current || editor.innerHTML === "") {
            // Only update if the actual visible content is different
            if (editor.innerHTML !== nextValue) {
                editor.innerHTML = nextValue;
                setIsEmpty(checkIsEmpty(nextValue));
            }
            lastValueRef.current = nextValue;
        }
        isInternalUpdateRef.current = false;
    }, [value]);

    const detectActiveStyle = useCallback(() => {
        if (!editorRef.current) return;
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);
        if (!editorRef.current.contains(range.commonAncestorContainer)) return;

        // Manually traverse up from selection to find font size
        let node: Node | null = selection.focusNode;
        let sizeFound = "3";

        while (node && node !== editorRef.current) {
            if (node instanceof HTMLElement && node.tagName === "FONT") {
                const size = node.getAttribute("size");
                if (size) {
                    sizeFound = size;
                    break;
                }
            }
            node = node.parentNode;
        }

        setActiveType(sizeFound);
    }, []);

    // Selection management
    const saveSelection = useCallback(() => {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            if (editorRef.current?.contains(range.commonAncestorContainer)) {
                savedRangeRef.current = range.cloneRange();
                detectActiveStyle();
            }
        }
    }, [detectActiveStyle]);

    const restoreSelection = useCallback(() => {
        if (savedRangeRef.current) {
            const selection = window.getSelection();
            if (selection) {
                selection.removeAllRanges();
                selection.addRange(savedRangeRef.current);
            }
        }
    }, []);

    // Listen for selection changes globally
    useEffect(() => {
        const handleSelectionChange = () => {
            // Detect style if the selection is inside our editor, 
            // regardless of activeElement (for smooth updates while clicking toolbar)
            const selection = window.getSelection();
            if (selection && selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                if (editorRef.current?.contains(range.commonAncestorContainer)) {
                    detectActiveStyle();
                    // Don't auto-save selection here if we are interacting with toolbar
                    if (!isInteractingRef.current) {
                        savedRangeRef.current = range.cloneRange();
                    }
                }
            }
        };

        document.addEventListener("selectionchange", handleSelectionChange);
        return () => document.removeEventListener("selectionchange", handleSelectionChange);
    }, [detectActiveStyle]);

    const handleInput = () => {
        const editor = editorRef.current;
        if (!editor) return;

        const html = editor.innerHTML;
        if (html !== lastValueRef.current) {
            lastValueRef.current = html;
            isInternalUpdateRef.current = true;
            onChange(html);
        }
        setIsEmpty(!html || html === "<br>" || html === "<div><br></div>");
    };

    const execCommand = (e: React.MouseEvent | React.ChangeEvent<HTMLSelectElement>, command: string, cmdValue?: string) => {
        if (e.type === 'change') {
            restoreSelection();
        } else if ('preventDefault' in e) {
            e.preventDefault();
        }

        document.execCommand(command, false, cmdValue);
        handleInput();

        requestAnimationFrame(() => {
            editorRef.current?.focus();
            saveSelection();
        });
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        const selection = window.getSelection();
        if (!selection || !selection.focusNode) return;

        if (e.key === " ") {
            const text = selection.focusNode.textContent || "";
            const offset = selection.focusOffset;

            // Handle bullet point auto-formatting: "- "
            if (offset === 1 && text.startsWith("-")) {
                e.preventDefault();
                const range = selection.getRangeAt(0);
                range.setStart(selection.focusNode, 0);
                range.setEnd(selection.focusNode, 1);
                selection.removeAllRanges();
                selection.addRange(range);
                document.execCommand("delete", false);
                document.execCommand("insertUnorderedList", false);
                handleInput();
            }
            // Handle numbered list auto-formatting: "1. "
            else if (offset === 2 && text.startsWith("1.")) {
                e.preventDefault();
                const range = selection.getRangeAt(0);
                range.setStart(selection.focusNode, 0);
                range.setEnd(selection.focusNode, 2);
                selection.removeAllRanges();
                selection.addRange(range);
                document.execCommand("delete", false);
                document.execCommand("insertOrderedList", false);
                handleInput();
            }
        } else if (e.key === "Backspace") {
            let node: Node | null = selection.focusNode;
            // Walk up to find a LI ancestor
            while (node && node !== editorRef.current) {
                if (node.nodeName === "LI") {
                    const li = node as HTMLElement;
                    const isEmpty = li.textContent === "" || li.innerHTML === "<br>" || li.innerHTML === "";

                    if (isEmpty) {
                        e.preventDefault();
                        const parentName = li.parentElement?.nodeName;
                        if (parentName === "OL") {
                            document.execCommand("insertOrderedList", false);
                        } else {
                            document.execCommand("insertUnorderedList", false);
                        }
                        handleInput();
                        
                        // Update active style to ensure toolbar reflects correct font state
                        requestAnimationFrame(() => {
                            detectActiveStyle();
                        });
                    }
                    break;
                }
                node = node.parentNode;
            }
        }
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.currentTarget.tagName === 'BUTTON' || e.currentTarget.tagName === 'SELECT') {
            // Note: we don't preventDefault for SELECT to allow interaction
            if (e.currentTarget.tagName === 'BUTTON') e.preventDefault();
            isInteractingRef.current = true;
        }
    };

    const handleMouseUp = () => {
        isInteractingRef.current = false;
        saveSelection();
    };

    return (
        <div className={seamless ? "flex flex-col h-full overflow-hidden" : "flex flex-col h-full border border-border rounded-md bg-background overflow-hidden"}>
            <div className="flex items-center gap-1 p-2 border-b border-border bg-secondary/40 flex-wrap">
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onMouseDown={handleMouseDown}
                    onClick={(e) => execCommand(e, "bold")}
                    title="Bold"
                >
                    <Bold className="h-4 w-4" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onMouseDown={handleMouseDown}
                    onClick={(e) => execCommand(e, "italic")}
                    title="Italic"
                >
                    <Italic className="h-4 w-4" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onMouseDown={handleMouseDown}
                    onClick={(e) => execCommand(e, "underline")}
                    title="Underline"
                >
                    <Underline className="h-4 w-4" />
                </Button>

                <div className="w-[1px] h-4 bg-border mx-1" />

                <div className="flex items-center gap-1 shrink-0">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onMouseDown={handleMouseDown}
                        onClick={(e) => execCommand(e, "insertUnorderedList")}
                        title="Bullet List"
                    >
                        <List className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onMouseDown={handleMouseDown}
                        onClick={(e) => execCommand(e, "insertOrderedList")}
                        title="Numbered List"
                    >
                        <ListOrdered className="h-4 w-4" />
                    </Button>
                </div>

                <div className="w-[1px] h-4 bg-border mx-1" />

                <div className="flex items-center gap-2 px-1">
                    <button
                        onMouseDown={handleMouseDown}
                        onClick={(e) => execCommand(e, "foreColor", "#ffffff")}
                        className="h-4 w-4 rounded-full bg-foreground border border-foreground/20 hover:scale-110 transition-transform"
                        title="Emphasis text"
                    />
                    <button
                        onMouseDown={handleMouseDown}
                        onClick={(e) => execCommand(e, "foreColor", "#999999")}
                        className="h-4 w-4 rounded-full bg-muted-foreground border border-foreground/20 hover:scale-110 transition-transform"
                        title="Muted text"
                    />
                </div>

                <div className="w-[1px] h-4 bg-border mx-1" />

                <select
                    className="bg-transparent text-[10px] md:text-xs border-none focus:ring-0 cursor-pointer outline-none shrink-0 font-medium uppercase tracking-widest px-2"
                    onChange={(e) => execCommand(e, "fontSize", e.target.value)}
                    onMouseDown={handleMouseDown}
                    value={activeType}
                >
                    <option value="3" className="bg-background">Normal</option>
                    <option value="7" className="bg-background">Heading 1</option>
                    <option value="6" className="bg-background">Heading 2</option>
                    <option value="5" className="bg-background">Heading 3</option>
                </select>
            </div>

            <div className="relative flex-1 overflow-hidden">
                <div
                    ref={editorRef}
                    contentEditable
                    onInput={handleInput}
                    onBlur={() => {
                        handleInput();
                    }}
                    onKeyDown={handleKeyDown}
                    onMouseUp={handleMouseUp}
                    onKeyUp={saveSelection}
                    onFocus={saveSelection}

                    className={`focus:outline-none prose dark:prose-invert max-w-none text-muted-foreground selection:bg-primary/20 
                    [&_b]:text-foreground [&_strong]:text-foreground
                    [&_font[color="#ffffff"]]:text-foreground [&_font[color="#999999"]]:text-muted-foreground 
                    [&_font[size='7']]:text-5xl [&_font[size='7']]:font-bold [&_font[size='7']]:text-foreground
                    [&_font[size='6']]:text-4xl [&_font[size='6']]:font-bold [&_font[size='6']]:text-foreground
                    [&_font[size='5']]:text-2xl [&_font[size='5']]:font-bold [&_font[size='5']]:text-foreground
                    [&_font[size='4']]:text-xl [&_font[size='4']]:font-bold [&_font[size='4']]:text-foreground
                    [&_font[size='3']]:text-base
                    [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4
                    [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-4
                    [&_li]:mb-1
                    [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-4
                    relative min-h-[150px] overflow-y-auto custom-scrollbar ${seamless ? "px-8 py-6 min-h-[400px]" : "p-4"}`}
                />
                {isEmpty && (
                    <div className={`absolute text-muted-foreground pointer-events-none opacity-25 z-10 select-none italic ${seamless ? "top-6 left-8" : "top-4 left-4"}`}>
                        {placeholder}
                    </div>
                )}
            </div>
        </div>
    );
}






