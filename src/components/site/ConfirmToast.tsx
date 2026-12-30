"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { HoldButton } from "@/components/HoldButton";
import { Icon } from "@/components/Icon";
import { useUi } from "@/store/cart";

/**
 * The site's own confirmation pop-up (instead of the browser's grey confirm box).
 * Used before removing a cart item or clearing the cart.
 * Focus starts on the safe button; Esc cancels; Tab stays inside.
 */
export function ConfirmToast() {
  const confirm = useUi((s) => s.confirm);
  const closeConfirm = useUi((s) => s.closeConfirm);
  const reduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!confirm) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => cancelRef.current?.focus(), 30);

    // Capture phase on window, so Esc / Tab don't also reach the cart drawer behind.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeConfirm();
      } else if (e.key === "Tab") {
        const buttons = Array.from(cardRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
        if (!buttons.length) return;
        e.preventDefault();
        e.stopPropagation();
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length;
        buttons[next].focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey, true);
      previouslyFocused?.focus?.();
    };
  }, [confirm, closeConfirm]);

  const accept = () => {
    confirm?.onConfirm();
    closeConfirm();
  };
  const confirmCls =
    "min-h-12 rounded-full bg-primary-container px-4 font-label text-label-lg text-on-primary-container shadow-[0_8px_24px_rgba(255,69,69,0.3)] transition hover:brightness-110 active:scale-[0.98]";

  return (
    <AnimatePresence>
      {confirm && (
        <div className="fixed inset-0 z-[75] flex items-end justify-center p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:items-center">
          {/* light dim behind the pop-up; tapping it cancels */}
          <motion.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={closeConfirm}
            aria-hidden
          />
          <motion.div
            key={confirm.id}
            ref={cardRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            className="relative w-full max-w-sm rounded-2xl bg-surface-sheet p-5 shadow-2xl ring-1 ring-border-interactive"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-chili-subtle text-chili-neon">
                <Icon name={confirm.icon ?? "delete"} size={22} />
              </span>
              <div className="min-w-0 pt-0.5">
                <h2 id="confirm-title" className="font-display text-headline-sm text-text-primary">
                  {confirm.title}
                </h2>
                <p id="confirm-message" className="mt-1 font-body text-body-md text-text-secondary">
                  {confirm.message}
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                ref={cancelRef}
                type="button"
                onClick={closeConfirm}
                className="min-h-12 rounded-full bg-surface-card px-4 font-label text-label-lg text-text-primary ring-1 ring-border-subtle transition hover:bg-surface-container-high active:scale-[0.98]"
              >
                {confirm.cancelLabel}
              </button>
              {confirm.hold ? (
                <HoldButton hint="Keep holding" onHold={accept} onPress={accept} fillClassName="bg-black/30" className={confirmCls}>
                  {confirm.confirmLabel}
                </HoldButton>
              ) : (
                <button type="button" onClick={accept} className={confirmCls}>
                  {confirm.confirmLabel}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
