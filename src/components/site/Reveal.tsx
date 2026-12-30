// Pure-CSS motion helpers (no JavaScript, so they cost nothing at page load).
// Scroll reveals use CSS scroll-driven animations where supported; in other
// browsers content simply appears without the effect. See globals.css.

export function Reveal({
  children,
  className = "",
  delay = 0,
  onLoad = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** animate once on page load (above the fold) instead of on scroll */
  onLoad?: boolean;
}) {
  return (
    <div className={`${onLoad ? "fade-up" : "reveal"} ${className}`} style={delay ? ({ "--d": `${delay * 1000}ms` } as React.CSSProperties) : undefined}>
      {children}
    </div>
  );
}

/** Wrapper kept for readability: each StaggerItem reveals as it scrolls in. */
export function Stagger({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`reveal h-full ${className}`}>{children}</div>;
}

/** Hero headline: words rise in one after another (visible immediately for fast LCP). */
export function HeroHeadline({ text, eyebrow, className = "" }: { text: string; eyebrow?: string; className?: string }) {
  const words = text.split(" ");
  return (
    <h1 className={className} aria-label={eyebrow ? `${eyebrow.replace(" · ", ", ")}: ${text}` : text}>
      {/* small quiet line ("SPICES CAFE · REHMAN GARH"), same style as the other section eyebrows */}
      {eyebrow && (
        <span className="mb-2 block font-label text-caption font-semibold uppercase tracking-wide text-text-secondary" aria-hidden>
          {eyebrow}
        </span>
      )}
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-1 align-bottom" aria-hidden>
          <span className="hero-word" style={{ "--i": i } as React.CSSProperties}>
            {w}
            {i < words.length - 1 ? " " : ""}
          </span>
        </span>
      ))}
    </h1>
  );
}

/** Hero image slow scale-in. */
export function HeroZoom({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="hero-zoom absolute inset-0">{children}</div>
    </div>
  );
}
