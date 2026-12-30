"use client";

import { animate, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useRef, useState } from "react";

const HOLD_SECONDS = 0.7;

/**
 * Press-and-hold button for actions that can't be undone. It fills up while held;
 * letting go early drains it and shows `hint` for a moment.
 * Keyboards and screen readers can't hold, so for them a normal press calls `onPress`.
 */
export function HoldButton({
  children,
  hint,
  onHold,
  onPress,
  onSecondTap,
  className,
  fillClassName,
}: {
  children: React.ReactNode;
  hint: string;
  onHold: () => void;
  onPress: () => void;
  /** Tapped again while the hint is showing: a way through for people who can't hold. */
  onSecondTap?: () => void;
  className: string;
  fillClassName: string;
}) {
  const reduce = useReducedMotion();
  const fill = useMotionValue(0);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const holding = useRef(false);
  const secondTap = useRef(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [hinting, setHinting] = useState(false);

  useEffect(
    () => () => {
      run.current?.stop();
      clearTimeout(hintTimer.current);
    },
    [],
  );

  const press = (e: React.PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    holding.current = true;
    run.current?.stop();
    run.current = animate(fill, 1, {
      duration: HOLD_SECONDS * (1 - fill.get()),
      ease: "linear",
      onComplete: () => {
        if (!holding.current) return;
        holding.current = false;
        fill.set(0);
        onHold();
      },
    });
  };

  const release = (showHint: boolean) => {
    if (!holding.current) return;
    holding.current = false;
    run.current?.stop();
    run.current = animate(fill, 0, { type: "spring", stiffness: 300, damping: 34 });
    if (!showHint) return;
    // Acted on in onClick: opening a pop-up already here would put it under the
    // finger, and the click that follows would hit its backdrop and close it.
    secondTap.current = hinting;
    setHinting(true);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHinting(false), 2000);
  };

  return (
    <button
      type="button"
      onPointerDown={press}
      onPointerUp={() => release(true)}
      onPointerLeave={() => release(false)}
      onPointerCancel={() => release(false)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // detail 0 = keyboard or screen reader, not a finger or mouse
        if (e.detail === 0) return onPress();
        if (!secondTap.current || !onSecondTap) return;
        secondTap.current = false;
        setHinting(false);
        onSecondTap();
      }}
      className={`relative isolate touch-manipulation select-none overflow-hidden [-webkit-touch-callout:none] ${className}`}
    >
      <motion.span
        aria-hidden
        className={`absolute inset-0 -z-10 origin-left ${fillClassName}`}
        style={reduce ? { opacity: fill } : { scaleX: fill }}
      />
      {/* both texts share one cell, so the button never changes size */}
      <span className="grid items-center justify-items-center">
        <span className={`col-start-1 row-start-1 flex items-center gap-2 transition-opacity duration-150 ${hinting ? "opacity-0" : ""}`}>{children}</span>
        <span role="status" className={`col-start-1 row-start-1 transition-opacity duration-150 ${hinting ? "" : "opacity-0"}`}>
          {hinting ? hint : ""}
        </span>
      </span>
    </button>
  );
}
