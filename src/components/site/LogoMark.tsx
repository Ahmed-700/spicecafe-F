import Image from "next/image";
import type { LogoSize, Settings } from "@/lib/types";

/** The cafe's logo kept in the site itself (public/brand), from assets/brand/7-spices-cafe-final-logo. */
export const BRAND_LOGO = { src: "/brand/spices-cafe-logo.webp", darkSrc: "/brand/spices-cafe-logo-dark.webp" };

/** The logo uploaded in Cafe Settings, or the brand logo when none is uploaded. */
export function siteLogo(settings: Pick<Settings, "logo_url" | "logo_dark_url">) {
  return settings.logo_url ? { src: settings.logo_url, darkSrc: settings.logo_dark_url ?? null } : BRAND_LOGO;
}

/** Header logo sizes (height in px on computers; phones use a slightly smaller step). */
export const LOGO_SIZES: { id: LogoSize; label: string; px: number }[] = [
  { id: "sm", label: "Small", px: 32 },
  { id: "md", label: "Medium", px: 40 },
  { id: "lg", label: "Large", px: 48 },
  { id: "xl", label: "Extra large", px: 56 },
];

// header: 56 px tall on phones, 64 px on computers
const HEIGHT: Record<LogoSize, string> = {
  sm: "h-7 md:h-8",
  md: "h-8 md:h-10",
  lg: "h-10 md:h-12",
  xl: "h-11 md:h-14",
};

// A thin outline in the light navbar colour: invisible on the light navbar, makes dark
// lettering readable on the dark one. Written out in full twice so Tailwind finds both classes.
const OUTLINE =
  "[filter:drop-shadow(1px_0_0_#faf7f2)_drop-shadow(-1px_0_0_#faf7f2)_drop-shadow(0_1px_0_#faf7f2)_drop-shadow(0_-1px_0_#faf7f2)]";
const OUTLINE_IN_DARK =
  "dark:[filter:drop-shadow(1px_0_0_#faf7f2)_drop-shadow(-1px_0_0_#faf7f2)_drop-shadow(0_1px_0_#faf7f2)_drop-shadow(0_-1px_0_#faf7f2)]";

/**
 * The uploaded logo at its natural shape (width follows the height).
 * `mode` forces the light or dark look (admin preview); "auto" follows the site's theme.
 * `height` (px) overrides the size classes (admin preview).
 */
export function LogoMark({
  src,
  darkSrc,
  alt,
  size = "md",
  mode = "auto",
  height,
  priority = false,
}: {
  src: string;
  darkSrc?: string | null;
  alt: string;
  size?: LogoSize;
  mode?: "auto" | "light" | "dark";
  height?: number;
  priority?: boolean;
}) {
  const sizing = height ? "" : HEIGHT[size] ?? HEIGHT.md;
  const style = height ? { width: "auto", height } : { width: "auto" };
  const base = `w-auto max-w-[45vw] object-contain object-left md:max-w-[260px] ${sizing}`;
  const img = (url: string, className: string, eager: boolean) => (
    <Image
      src={url}
      alt={alt}
      width={480}
      height={240}
      sizes="260px"
      priority={eager}
      className={`${base} ${className}`}
      style={style}
    />
  );

  if (mode === "light") return img(src, "", priority);
  if (mode === "dark") return darkSrc ? img(darkSrc, "", priority) : img(src, OUTLINE, priority);
  if (darkSrc) {
    return (
      <>
        {img(src, "dark:hidden", priority)}
        {img(darkSrc, "hidden dark:block", false)}
      </>
    );
  }
  return img(src, OUTLINE_IN_DARK, priority);
}
