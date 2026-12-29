import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { useSettings } from '@/lib/settings-context';
import { cn } from '@/lib/utils';

const VIEWPORT_MARGIN = 12;
const CURSOR_GAP_ABOVE = 22;
const CURSOR_GAP_BELOW = 28;
const SHOW_DWELL_MS = 75;
const HIDE_GRACE_MS = 90;
const LONG_TEXT_THRESHOLD = 110;
const MAX_DISPLAY_CHARS = 175;
const ALREADY_LARGE_PX = 26;

const READABLE_SELECTOR =
    'p, h1, h2, h3, h4, h5, h6, span, li, a, label, button, input, textarea, select, img, strong, em, b, i, td, th, dt, dd, figcaption, blockquote, [role="button"], [role="tab"], [role="menuitem"], [data-hover-text]';

const BLOCK_TAGS = new Set([
    'P', 'DIV', 'SECTION', 'ARTICLE', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
    'BLOCKQUOTE', 'FIGCAPTION', 'TD', 'TH', 'DT', 'DD', 'HEADER', 'FOOTER', 'NAV',
]);

/** Clean whitespace without forcing a synchronous layout reflow (unlike innerText). */
function normalizeText(raw: string | null | undefined): string {
    if (!raw) return '';
    return raw.replace(/\s+/g, ' ').trim();
}

/** Check if cleaned text has at least one real letter or digit. */
function isMeaningfulText(text: string): boolean {
    return text.length >= 1 && /[a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF]/.test(text);
}

/** Cleanly truncate at a word boundary without cutting words in half. */
function truncateAtWord(text: string, maxLen: number): string {
    if (text.length <= maxLen) return text;
    const sliced = text.slice(0, maxLen);
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced;
    return cut.replace(/[,;:\-–—]+$/, '').trim() + '…';
}

/**
 * Extract the exact sentence under the cursor inside a long paragraph
 * using caretPositionFromPoint / caretRangeFromPoint (no layout thrashing).
 */
function extractSentenceAtPoint(container: HTMLElement, cx: number, cy: number): string | null {
    try {
        let textNode: Node | null = null;
        let offset = 0;

        const doc = document as Document & {
            caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
            caretRangeFromPoint?: (x: number, y: number) => Range | null;
        };

        if (typeof doc.caretPositionFromPoint === 'function') {
            const pos = doc.caretPositionFromPoint(cx, cy);
            if (pos && pos.offsetNode.nodeType === Node.TEXT_NODE && container.contains(pos.offsetNode)) {
                textNode = pos.offsetNode;
                offset = pos.offset;
            }
        } else if (typeof doc.caretRangeFromPoint === 'function') {
            const range = doc.caretRangeFromPoint(cx, cy);
            if (range && range.startContainer.nodeType === Node.TEXT_NODE && container.contains(range.startContainer)) {
                textNode = range.startContainer;
                offset = range.startOffset;
            }
        }

        if (!textNode) return null;

        // Compute character offset inside container's combined textContent
        let fullText = '';
        let cursorIndex = -1;
        const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
        let current = walker.nextNode();
        while (current) {
            const chunk = current.textContent || '';
            if (current === textNode) {
                cursorIndex = fullText.length + offset;
            }
            fullText += chunk;
            current = walker.nextNode();
        }

        if (cursorIndex < 0 || !fullText.trim()) return null;

        // Find sentence boundaries around cursorIndex
        const sentenceBreak = /[.!?]+(?:\s+|$)/g;
        let start = 0;
        let end = fullText.length;
        let match: RegExpExecArray | null;

        while ((match = sentenceBreak.exec(fullText)) !== null) {
            const boundaryEnd = match.index + match[0].length;
            if (boundaryEnd <= cursorIndex) {
                start = boundaryEnd;
            } else {
                end = match.index + match[0].trimEnd().length;
                break;
            }
        }

        const sentence = normalizeText(fullText.slice(start, end));
        if (sentence.length >= 4) {
            return truncateAtWord(sentence, MAX_DISPLAY_CHARS);
        }
    } catch {
        // Fall through to standard extraction
    }
    return null;
}

/** Collect visible text from an element with clean spacing between sibling blocks. */
function getCleanElementText(el: HTMLElement): string {
    // Fast path for leaf or simple inline elements
    if (el.childElementCount === 0) {
        return normalizeText(el.textContent);
    }

    const parts: string[] = [];
    const walk = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const t = node.textContent;
            if (t && t.trim()) parts.push(t.trim());
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        const elem = node as HTMLElement;
        if (elem.getAttribute('aria-hidden') === 'true') return;
        if (elem.tagName === 'SVG' || elem.tagName === 'SCRIPT' || elem.tagName === 'STYLE') return;
        if (BLOCK_TAGS.has(elem.tagName) && parts.length > 0) {
            parts.push(' ');
        }
        for (let i = 0; i < elem.childNodes.length; i++) {
            walk(elem.childNodes[i]);
        }
    };
    walk(el);
    return normalizeText(parts.join(' '));
}

export function MagnifyingMouse() {
    const { magnifyingMouse, reduceMotion } = useSettings();
    const [hoverText, setHoverText] = useState<string | null>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [canHover, setCanHover] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    });

    const bubbleRef = useRef<HTMLDivElement | null>(null);
    const bubbleSizeRef = useRef({ width: 220, height: 56 });
    const cursorRef = useRef({ x: -1000, y: -1000 });
    const latestTargetRef = useRef<Element | null>(null);
    const lastRawElRef = useRef<Element | null>(null);
    const lastCaretCheckPosRef = useRef({ x: -1000, y: -1000 });
    const lastTargetIsLongRef = useRef(false);
    const fontSizeCacheRef = useRef(new WeakMap<HTMLElement, number>());
    const isVisibleRef = useRef(false);
    const hoverTextRef = useRef<string | null>(null);
    const rafRef = useRef<number | null>(null);
    const showTimerRef = useRef<number | null>(null);
    const hideTimerRef = useRef<number | null>(null);

    const rawX = useMotionValue(-1000);
    const rawY = useMotionValue(-1000);

    const springX = useSpring(rawX, { stiffness: 520, damping: 36, mass: 0.35 });
    const springY = useSpring(rawY, { stiffness: 520, damping: 36, mass: 0.35 });

    // Listen for fine-pointer capability (desktop/laptop trackpad or mouse, never touch)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
        const update = () => setCanHover(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    // Keep position clamped cleanly inside the viewport without React re-renders
    const updatePosition = React.useCallback(
        (cx: number, cy: number, snap = false) => {
            const { width, height } = bubbleSizeRef.current;
            const vw = window.innerWidth;
            const vh = window.innerHeight;

            const clampedX = Math.max(
                VIEWPORT_MARGIN,
                Math.min(cx - width / 2, vw - width - VIEWPORT_MARGIN)
            );

            let clampedY = cy - height - CURSOR_GAP_ABOVE;
            if (clampedY < VIEWPORT_MARGIN) {
                clampedY = Math.min(cy + CURSOR_GAP_BELOW, vh - height - VIEWPORT_MARGIN);
            }

            if (snap || reduceMotion) {
                rawX.jump(clampedX);
                rawY.jump(clampedY);
                springX.jump(clampedX);
                springY.jump(clampedY);
            } else {
                rawX.set(clampedX);
                rawY.set(clampedY);
            }
        },
        [rawX, rawY, springX, springY, reduceMotion]
    );

    // Re-measure bubble dimensions ONLY when text changes (never during mousemove)
    useLayoutEffect(() => {
        if (!isVisible || !bubbleRef.current) return;
        const rect = bubbleRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            bubbleSizeRef.current = { width: rect.width, height: rect.height };
            updatePosition(cursorRef.current.x, cursorRef.current.y, false);
        }
    }, [hoverText, isVisible, updatePosition]);

    useEffect(() => {
        if (!magnifyingMouse || !canHover) {
            isVisibleRef.current = false;
            setIsVisible(false);
            return;
        }

        const clearTimers = () => {
            if (showTimerRef.current !== null) {
                window.clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }
            if (hideTimerRef.current !== null) {
                window.clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }
        };

        const dismissImmediately = () => {
            clearTimers();
            lastRawElRef.current = null;
            lastTargetIsLongRef.current = false;
            if (isVisibleRef.current) {
                isVisibleRef.current = false;
                setIsVisible(false);
            }
        };

        const scheduleHide = () => {
            if (showTimerRef.current !== null) {
                window.clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }
            if (!isVisibleRef.current || hideTimerRef.current !== null) return;
            hideTimerRef.current = window.setTimeout(() => {
                hideTimerRef.current = null;
                isVisibleRef.current = false;
                setIsVisible(false);
            }, HIDE_GRACE_MS);
        };

        const presentText = (cleaned: string, cx: number, cy: number) => {
            if (hideTimerRef.current !== null) {
                window.clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }

            const apply = () => {
                const wasHidden = !isVisibleRef.current;
                if (hoverTextRef.current !== cleaned) {
                    hoverTextRef.current = cleaned;
                    setHoverText(cleaned);
                }
                if (wasHidden) {
                    updatePosition(cx, cy, true);
                    isVisibleRef.current = true;
                    setIsVisible(true);
                }
            };

            if (isVisibleRef.current) {
                // Already open: update instantaneously for fluid reading
                apply();
            } else {
                // First appearance: brief dwell avoids flickering while sweeping cursor
                if (showTimerRef.current !== null) {
                    window.clearTimeout(showTimerRef.current);
                }
                showTimerRef.current = window.setTimeout(() => {
                    showTimerRef.current = null;
                    apply();
                }, SHOW_DWELL_MS);
            }
        };

        const getCachedFontSize = (el: HTMLElement): number => {
            const cached = fontSizeCacheRef.current.get(el);
            if (cached !== undefined) return cached;
            try {
                const size = parseFloat(window.getComputedStyle(el).fontSize || '0');
                fontSizeCacheRef.current.set(el, size);
                return size;
            } catch {
                return 0;
            }
        };

        const inspectTarget = (rawEl: Element, cx: number, cy: number): { text: string | null; isLong: boolean } => {
            if (rawEl.closest('[data-no-hover-reader]')) {
                return { text: null, isLong: false };
            }

            // Skip canvas/video/audio interactive surfaces
            const tag = rawEl.tagName;
            if (tag === 'CANVAS' || tag === 'VIDEO' || tag === 'AUDIO' || tag === 'IFRAME') {
                return { text: null, isLong: false };
            }

            // Handle SVG icons: only read if an enclosing button/link/svg has explicit accessible text
            if (rawEl instanceof SVGElement) {
                const interactive = rawEl.closest<HTMLElement>('button, a, [role="button"], [data-hover-text]');
                if (!interactive) return { text: null, isLong: false };
                const label =
                    interactive.dataset.hoverText ||
                    interactive.getAttribute('aria-label') ||
                    interactive.getAttribute('title') ||
                    getCleanElementText(interactive);
                const cleaned = normalizeText(label);
                return { text: isMeaningfulText(cleaned) ? truncateAtWord(cleaned, MAX_DISPLAY_CHARS) : null, isLong: false };
            }

            const element = rawEl as HTMLElement;

            // 1. Inputs & Textareas (NEVER reveal password values!)
            if (element instanceof HTMLInputElement) {
                const raw =
                    element.type === 'password'
                        ? element.placeholder || element.getAttribute('aria-label') || 'Password input'
                        : element.value || element.placeholder || element.getAttribute('aria-label');
                const cleaned = normalizeText(raw);
                return { text: isMeaningfulText(cleaned) ? truncateAtWord(cleaned, MAX_DISPLAY_CHARS) : null, isLong: false };
            }
            if (element instanceof HTMLTextAreaElement) {
                const cleaned = normalizeText(element.value || element.placeholder || element.getAttribute('aria-label'));
                return { text: isMeaningfulText(cleaned) ? truncateAtWord(cleaned, MAX_DISPLAY_CHARS) : null, isLong: false };
            }

            // 2. Select elements
            if (element instanceof HTMLSelectElement) {
                const selected = element.options[element.selectedIndex];
                const cleaned = normalizeText(selected?.text || element.getAttribute('aria-label'));
                return { text: isMeaningfulText(cleaned) ? truncateAtWord(cleaned, MAX_DISPLAY_CHARS) : null, isLong: false };
            }

            // 3. Images with meaningful alt/title
            if (element instanceof HTMLImageElement) {
                const cleaned = normalizeText(element.alt || element.title || element.getAttribute('aria-label'));
                return { text: isMeaningfulText(cleaned) ? truncateAtWord(cleaned, MAX_DISPLAY_CHARS) : null, isLong: false };
            }

            // 4. Semantic & text containers
            const target =
                element.closest<HTMLElement>(READABLE_SELECTOR) ||
                (element.tagName === 'DIV' && element.childElementCount === 0 ? element : null);

            if (!target) return { text: null, isLong: false };

            // Suppress Hover Reader on text that is already large (>= 26px)
            if (getCachedFontSize(target) >= ALREADY_LARGE_PX) {
                return { text: null, isLong: false };
            }

            const explicitText = normalizeText(
                target.dataset.hoverText || target.getAttribute('aria-label') || target.getAttribute('title')
            );

            // Prefer explicit labels on controls/links without long body copy
            if (explicitText && (target.tagName === 'BUTTON' || target.tagName === 'A' || target.dataset.hoverText)) {
                return { text: truncateAtWord(explicitText, MAX_DISPLAY_CHARS), isLong: false };
            }

            // Avoid mashing together giant multi-section card wrappers when hovering empty padding inside a card link
            const rawText = getCleanElementText(target);
            if (!isMeaningfulText(rawText)) {
                return { text: isMeaningfulText(explicitText) ? truncateAtWord(explicitText, MAX_DISPLAY_CHARS) : null, isLong: false };
            }

            // For long paragraphs, dynamically track the exact sentence under the cursor
            if (rawText.length > LONG_TEXT_THRESHOLD) {
                const sentence = extractSentenceAtPoint(target, cx, cy);
                if (sentence && isMeaningfulText(sentence)) {
                    return { text: sentence, isLong: true };
                }
                const firstSentence = rawText.split(/(?<=[.!?])\s+/)[0];
                if (firstSentence && firstSentence.length >= 12 && firstSentence.length <= MAX_DISPLAY_CHARS) {
                    return { text: firstSentence, isLong: true };
                }
                return { text: truncateAtWord(rawText, MAX_DISPLAY_CHARS), isLong: true };
            }

            return { text: rawText, isLong: false };
        };

        const handlePointerMove = (e: PointerEvent) => {
            // Ignore touch pointers or active drags (sliders, text selection, drag-and-drop)
            if (e.pointerType !== 'mouse' || e.buttons !== 0) {
                dismissImmediately();
                return;
            }

            const cx = e.clientX;
            const cy = e.clientY;
            cursorRef.current = { x: cx, y: cy };
            latestTargetRef.current = e.target instanceof Element ? e.target : null;

            if (rafRef.current !== null) return;

            rafRef.current = window.requestAnimationFrame(() => {
                rafRef.current = null;
                const { x, y } = cursorRef.current;

                // Always update floating position smoothly (zero React re-renders)
                if (isVisibleRef.current) {
                    updatePosition(x, y, false);
                }

                const rawEl = latestTargetRef.current;
                if (!rawEl) {
                    lastRawElRef.current = null;
                    scheduleHide();
                    return;
                }

                const sameElement = rawEl === lastRawElRef.current;
                if (sameElement) {
                    // For short elements, skip DOM inspection completely!
                    if (!lastTargetIsLongRef.current) return;
                    // For long paragraphs, re-check sentence only after moving >= 14px
                    const dx = x - lastCaretCheckPosRef.current.x;
                    const dy = y - lastCaretCheckPosRef.current.y;
                    if (dx * dx + dy * dy < 196) return;
                }

                lastRawElRef.current = rawEl;
                lastCaretCheckPosRef.current = { x, y };

                const { text, isLong } = inspectTarget(rawEl, x, y);
                lastTargetIsLongRef.current = isLong;

                if (text) {
                    presentText(text, x, y);
                } else {
                    scheduleHide();
                }
            });
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') dismissImmediately();
        };

        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('scroll', dismissImmediately, { passive: true, capture: true });
        window.addEventListener('pointerdown', dismissImmediately, { passive: true, capture: true });
        window.addEventListener('blur', dismissImmediately);
        window.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mouseleave', dismissImmediately);
        document.addEventListener('inertia:start', dismissImmediately);

        return () => {
            clearTimers();
            if (rafRef.current !== null) {
                window.cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('scroll', dismissImmediately, { capture: true });
            window.removeEventListener('pointerdown', dismissImmediately, { capture: true });
            window.removeEventListener('blur', dismissImmediately);
            window.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mouseleave', dismissImmediately);
            document.removeEventListener('inertia:start', dismissImmediately);
        };
    }, [magnifyingMouse, canHover, updatePosition]);

    if (!magnifyingMouse || !canHover) return null;

    const isLongSentence = (hoverText?.length ?? 0) > 52;

    return (
        <AnimatePresence>
            {isVisible && hoverText && (
                <motion.div
                    ref={bubbleRef}
                    aria-hidden="true"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={
                        reduceMotion
                            ? { duration: 0.08 }
                            : { type: 'spring', stiffness: 520, damping: 32, mass: 0.45 }
                    }
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        x: reduceMotion ? rawX : springX,
                        y: reduceMotion ? rawY : springY,
                        pointerEvents: 'none',
                        userSelect: 'none',
                        zIndex: 999999,
                        willChange: 'transform, opacity',
                    }}
                    className={cn(
                        'relative overflow-hidden w-max max-w-[min(440px,calc(100vw-24px))] rounded-[1.5rem]',
                        reduceMotion
                            ? 'bg-[#fffdf9]/95 dark:bg-slate-900/95'
                            : 'bg-white/68 dark:bg-slate-900/62 backdrop-blur-md backdrop-saturate-150',
                        'border border-white/80 dark:border-white/20',
                        'shadow-[0_14px_38px_rgba(15,23,42,0.16),0_2px_8px_rgba(15,23,42,0.08),inset_0_1.5px_1px_rgba(255,255,255,0.95),inset_0_-1.5px_2px_rgba(15,23,42,0.06)]',
                        'dark:shadow-[0_16px_42px_rgba(0,0,0,0.55),0_2px_10px_rgba(0,0,0,0.35),inset_0_1.5px_1px_rgba(255,255,255,0.28),inset_0_-1.5px_2px_rgba(0,0,0,0.35)]',
                        'text-slate-950 dark:text-white font-bold text-lg sm:text-[21px] leading-snug tracking-[0.005em] break-words',
                        isLongSentence ? 'px-5 py-3.5 text-left' : 'px-4 py-2.5 text-center'
                    )}
                >
                    {/* Subtle optical glass curvature sheen */}
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/40 via-transparent to-black/[0.03] dark:from-white/[0.12] dark:via-transparent dark:to-black/20"
                    />
                    <span className="relative z-10 drop-shadow-[0_1px_0_rgba(255,255,255,0.65)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                        {hoverText}
                    </span>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
