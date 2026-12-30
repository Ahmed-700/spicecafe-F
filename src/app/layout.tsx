import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import { HOME_DESCRIPTION, HOME_TITLE, SHARED_OPEN_GRAPH } from "@/lib/seo";
import { INSTALL_INIT_SCRIPT } from "@/lib/install";
import { THEME_COLOR, THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

// One font family for the whole site (Stitch light theme), self-hosted at build time by next/font.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: "%s · Spices Cafe",
  },
  description: HOME_DESCRIPTION,
  applicationName: "Spices Cafe",
  appleWebApp: { title: "Spices Cafe" },
  openGraph: SHARED_OPEN_GRAPH,
};

export const viewport: Viewport = {
  // light by default; the theme script updates it when the visitor chose dark
  themeColor: THEME_COLOR.light,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Pages are pre-rendered in light mode; the script switches to the saved theme before the
    // first paint (suppressHydrationWarning: React accepts the attribute the script set).
    <html lang="en" data-theme="light" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INSTALL_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
