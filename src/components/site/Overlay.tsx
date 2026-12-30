"use client";

import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo, type Variants } from "motion/react";
import { useEffect, useRef } from "react";
import { PANEL } from "@/lib/springs";

const isDesktop = () => window.matchMedia("(min-width: 48rem)").matches;

/** The card or button that was clicked last outside any overlay: where a window grows from. */
let trigger: Element | null = null;
const GROW_FROM = 0.6;

/** Where the panel waits when it is closed. Read when the animation starts, never on the server. */
const closed: Record<"modal" | "drawer", () => { x?: number | string; y?: number | string; scale?: number; opacity?: number }> = {
  drawer: () => (isDesktop() ? { x: "100%" } : { y: "100%" }),
  modal: () => {
    if (!isDesktop()) return { y: "100%" };
    const box = trigger?.isConnected ? trigger.getBoundingClientRect() : null;
    // The window sits in the middle of the screen. Shrinking it around the trigger's
    // centre is the same as shrinking it in place and moving it part of the way there.
    const pull = (center: number, middle: number) => (center - middle) * (1 - GROW_FROM);
    return {
      x: box ? pull(box.left + box.width / 2, window.innerWidth / 2) : 0,
      y: box ? pull(box.top + box.height / 2, window.innerHeight / 2) : 0,
      scale: GROW_FROM,
      opacity: 0,
    };
  },
};

const PANEL_VARIANTS: Variants = {
  closed: (v: "modal" | "drawer" | "fade") => (v === "fade" ? { opacity: 0 } : closed[v]()),
  open: { x: 0, y: 0, scale: 1, opacity: 1 },
};

/**
 * Accessible overlay: bottom sheet on mobile (swipe down to close), centred
 * modal that grows from the clicked card (variant "modal") or right drawer (variant "drawer") on desktop.
 * Traps focus, closes on Escape, locks page scroll.
 */
export function Overlay({
  open,
  onClose,
  label,
  variant = "modal",
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  variant?: "modal" | "drawer";
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const dragControls = useDragControls();

  useEffect(() => {
    // capture phase: runs before the click opens the window (keyboard clicks count too)
    const remember = (e: MouseEvent) => {
      const el = e.target instanceof Element && !e.target.closest("[data-overlay]") ? e.target.closest("article, button, a") : null;
      if (el) trigger = el;
    };
    window.addEventListener("click", remember, true);
    return () => window.removeEventListener("click", remember, true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );
    const t = setTimeout(() => (focusables()[0] ?? panelRef.current)?.focus(), 50);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const els = focusables();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  const desktop =
    variant === "drawer"
      ? "md:inset-y-0 md:right-0 md:left-auto md:top-0 md:h-full md:max-h-none md:w-[440px] md:rounded-none md:rounded-l-2xl"
      : "md:inset-auto md:left-1/2 md:top-1/2 md:max-h-[88vh] md:w-[560px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl";

  return (
    <AnimatePresence>
      {open && (
        <div data-overlay className="fixed inset-0 z-[60]">
          <motion.div
            className="absolute inset-0 bg-black/65"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden
          />
          <div className={`absolute inset-x-0 bottom-0 max-h-[92dvh] ${desktop}`}>
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={label}
              tabIndex={-1}
              className={`flex max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl bg-surface-sheet shadow-float ring-1 ring-border-subtle outline-none md:h-full md:max-h-[inherit] ${
                variant === "drawer" ? "md:rounded-none md:rounded-l-2xl" : "md:rounded-2xl"
              }`}
              variants={PANEL_VARIANTS}
              custom={reduce ? "fade" : variant}
              initial="closed"
              animate="open"
              exit="closed"
              transition={{ ...PANEL, opacity: { duration: 0.18 } }}
              drag={reduce ? false : "y"}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              dragListener={false}
              dragControls={dragControls}
              onDragEnd={onDragEnd}
            >
              <DragHandle onStart={(e) => dragControls.start(e)} />
              {children}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Grab bar at the top of the sheet (mobile). Dragging it pulls the sheet down. */
function DragHandle({ onStart }: { onStart: (e: React.PointerEvent) => void }) {
  return (
    <div
      className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center md:hidden"
      onPointerDown={onStart}
      aria-hidden
    >
      <span className="h-1.5 w-10 rounded-full bg-border-interactive" />
    </div>
  );
}
