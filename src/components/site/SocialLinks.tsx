import type { Settings } from "@/lib/types";

// Simple brand glyphs (no third-party icon CDN). Shown only when a real link is saved in Admin → Settings.
const GLYPH: Record<string, { label: string; path: string }> = {
  facebook: {
    label: "Facebook",
    path: "M14 8h3V4h-3c-2.8 0-4 1.7-4 4.3V10H7v4h3v10h4V14h3l1-4h-4V8.6c0-.4.2-.6.6-.6Z",
  },
  instagram: {
    label: "Instagram",
    path: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4ZM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4ZM12 2c-2.7 0-3 0-4.1.1C4.3 2.3 2.3 4.3 2.1 7.9 2 9 2 9.3 2 12s0 3 .1 4.1c.2 3.6 2.2 5.6 5.8 5.8 1.1.1 1.4.1 4.1.1s3 0 4.1-.1c3.6-.2 5.6-2.2 5.8-5.8.1-1.1.1-1.4.1-4.1s0-3-.1-4.1c-.2-3.6-2.2-5.6-5.8-5.8C15 2 14.7 2 12 2Zm0 1.8c2.7 0 3 0 4 .1 2.6.1 3.9 1.4 4 4 .1 1 .1 1.3.1 4s0 3-.1 4c-.1 2.6-1.4 3.9-4 4-1 .1-1.3.1-4 .1s-3 0-4-.1c-2.6-.1-3.9-1.4-4-4-.1-1-.1-1.3-.1-4s0-3 .1-4c.1-2.6 1.4-3.9 4-4 1-.1 1.3-.1 4-.1Z",
  },
  x: {
    label: "X (Twitter)",
    path: "M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z",
  },
  tiktok: {
    label: "TikTok",
    path: "M16.6 2h-3.3v13.3a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.3 6.3 0 1 0 5.3 6.2V8.6a7.4 7.4 0 0 0 4.3 1.4V6.7A4.3 4.3 0 0 1 16.6 2Z",
  },
};

export function SocialLinks({ links, className = "" }: { links: Settings["social_links"]; className?: string }) {
  const entries = Object.entries(links ?? {}).filter(([k, v]) => GLYPH[k] && typeof v === "string" && /^https?:\/\//.test(v));
  if (!entries.length) return null;
  return (
    <ul className={`flex gap-2 ${className}`}>
      {entries.map(([k, href]) => (
        <li key={k}>
          <a
            href={href as string}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={GLYPH[k].label}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-text-secondary hover:text-text-primary"
          >
            <svg viewBox="0 0 24 24" width={20} height={20} fill="currentColor" aria-hidden>
              <path d={GLYPH[k].path} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
