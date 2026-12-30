"use client";

import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { EDGE_LEAD, EDGE_TRAIL } from "@/lib/springs";

/**
 * The highlight behind the active tab. It stretches towards the new tab (front edge
 * first) and then pulls its back edge in. Only a clip-path moves, so nothing is laid out again.
 *
 * Put it first inside a `relative isolate group/glide` row whose tabs have data-glide={key}.
 * It is drawn at -z-10: above a tab's own background (-z-20), below its text.
 * Until it has been measured the active tab must show its own background:
 * hide that one with `group-data-[glide=ready]/glide:opacity-0`.
 */
export function GlidePill({
  activeKey,
  className,
  layerClassName = "inset-0",
}: {
  activeKey: string | null;
  /** the pill's colour */
  className: string;
  layerClassName?: string;
}) {
  const layer = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const opacity = useMotionValue(0);
  const shown = useRef(false);
  const clipPath = useMotionTemplate`inset(0px calc(100% - ${right}px) 0px ${left}px round 999px)`;

  useLayoutEffect(() => {
    const row = layer.current?.parentElement;
    if (!row) return;
    const measure = () => {
      const tab = activeKey == null ? null : row.querySelector<HTMLElement>(`[data-glide="${CSS.escape(activeKey)}"]`);
      return tab && tab.offsetWidth > 0 ? { l: tab.offsetLeft, r: tab.offsetLeft + tab.offsetWidth } : null;
    };
    const jump = () => {
      const to = measure();
      shown.current = Boolean(to);
      opacity.jump(to ? 1 : 0);
      if (to) {
        left.jump(to.l);
        right.jump(to.r);
      }
      row.dataset.glide = "ready";
    };

    const to = measure();
    if (to && shown.current && !reduce) {
      const forward = to.l > left.get();
      animate(left, to.l, forward ? EDGE_TRAIL : EDGE_LEAD);
      animate(right, to.r, forward ? EDGE_LEAD : EDGE_TRAIL);
    } else {
      jump();
    }

    // Font loaded, window resized, row shown: follow without animating.
    // (The observer also reports once when it starts; that one is not a change.)
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) first = false;
      else jump();
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [activeKey, reduce, left, right, opacity]);

  return (
    <span ref={layer} aria-hidden className={`pointer-events-none absolute -z-10 ${layerClassName}`}>
      <motion.span className={`absolute inset-0 ${className}`} style={{ clipPath, opacity }} />
    </span>
  );
}
