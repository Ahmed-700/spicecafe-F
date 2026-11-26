import { ICON_PATHS, type IconName } from "./icon-paths";

export type { IconName };

/** Material Symbols icon (same family as the Stitch designs), inlined as SVG. */
export function Icon({
  name,
  size = 20,
  fill = false,
  className = "",
  label,
}: {
  name: IconName;
  size?: number;
  fill?: boolean;
  className?: string;
  /** Accessible label. Omit for decorative icons. */
  label?: string;
}) {
  const p = ICON_PATHS[name];
  return (
    <svg
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      fill="currentColor"
      className={`shrink-0 ${className}`}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
    >
      <path d={fill ? (p.f ?? p.o) : p.o} />
    </svg>
  );
}
