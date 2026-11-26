"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

function Chili({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M44 10c2-4 6-6 9-5-2 1-4 3-4 6 3 3 3 8-1 13C40 36 24 52 9 56c-3 1-4-2-1-4 12-8 22-22 28-34 2-5 5-8 8-8Z" fill="#ff4545" />
      <path d="M44 10c-1 3 0 5 4 6" stroke="#00d084" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M30 28c-4 8-10 15-16 20" stroke="#ffb3ac" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function StarAnise({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={i} cx="32" cy="16" rx="6" ry="14" fill="#8a4b22" stroke="#c97a3d" strokeWidth="1.5" transform={`rotate(${i * 45} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="5" fill="#5a2e12" />
    </svg>
  );
}

function Cardamom({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <ellipse cx="32" cy="32" rx="12" ry="22" fill="#7aa35a" stroke="#a9cf86" strokeWidth="2" transform="rotate(35 32 32)" />
      <path d="M22 22c6 6 14 14 20 20" stroke="#4d6e36" strokeWidth="2" fill="none" />
    </svg>
  );
}

/** Floating spice decorations with gentle parallax + bobbing (hero only). */
export function SpiceDecor() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -120]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -60]);
  const y3 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -180]);
  const bob = (d: number) =>
    reduce ? {} : { animate: { rotate: [0, 8, -4, 0], y: [0, -10, 4, 0] }, transition: { duration: d, repeat: Infinity, ease: "easeInOut" as const } };

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
      <motion.div style={{ y: y1 }} className="absolute -right-2 top-6 w-14 opacity-90 md:right-[46%] md:top-8 md:w-16">
        <motion.div {...bob(7)}>
          <Chili />
        </motion.div>
      </motion.div>
      <motion.div style={{ y: y2 }} className="absolute bottom-10 right-10 w-10 opacity-70 md:bottom-auto md:right-5 md:top-5 md:w-12">
        <motion.div {...bob(9)}>
          <StarAnise />
        </motion.div>
      </motion.div>
      <motion.div style={{ y: y3 }} className="absolute left-[55%] top-[55%] hidden w-9 opacity-60 md:block">
        <motion.div {...bob(8)}>
          <Cardamom />
        </motion.div>
      </motion.div>
      <motion.div style={{ y: y2 }} className="absolute -left-3 bottom-4 w-12 rotate-[200deg] opacity-40">
        <motion.div {...bob(10)}>
          <Chili />
        </motion.div>
      </motion.div>
    </div>
  );
}
