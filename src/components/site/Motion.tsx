function Chili({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M44 10c2-4 6-6 9-5-2 1-4 3-4 6 3 3 3 8-1 13C40 36 24 52 9 56c-3 1-4-2-1-4 12-8 22-22 28-34 2-5 5-8 8-8Z" fill="#ff4545" />
      <path d="M44 10c-1 3 0 5 4 6" stroke="#00d084" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M30 28c-4 8-10 15-16 20" stroke="#ffb3ac" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** One small chili in the hero's top corner (still, decoration only). */
export function SpiceDecor() {
  return <Chili className="pointer-events-none absolute right-2 top-2 z-10 w-10 md:right-1 md:top-1" />;
}
