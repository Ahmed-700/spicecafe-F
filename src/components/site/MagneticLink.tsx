"use client";

import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { FOLLOW } from "@/lib/springs";

const REACH = 6; // px the button moves; its label moves half as much again

/** Main call-to-action link that leans towards the mouse. Touch and keyboard: a normal link. */
export function MagneticLink({ children, className, ...link }: Omit<React.ComponentProps<typeof Link>, "ref">) {
  const reduce = useReducedMotion();
  const x = useSpring(0, FOLLOW);
  const y = useSpring(0, FOLLOW);
  const labelX = useTransform(x, (v) => v * 0.5);
  const labelY = useTransform(y, (v) => v * 0.5);

  const follow = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    const lean = (pointer: number, start: number, size: number) => Math.max(-1, Math.min(1, ((pointer - start) / size) * 2 - 1)) * REACH;
    // the box has already moved with the button: measure from where it rests
    x.set(lean(e.clientX, box.left - x.get(), box.width));
    y.set(lean(e.clientY, box.top - y.get(), box.height));
  };
  const rest = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div style={{ x, y }} onPointerMove={follow} onPointerLeave={rest}>
      <Link {...link} className={className}>
        <motion.span style={{ x: labelX, y: labelY }} className="flex items-center gap-2">
          {children}
        </motion.span>
      </Link>
    </motion.div>
  );
}
