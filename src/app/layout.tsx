import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { SiteStage } from "@/components/canvas/SiteStage";
import { HudFrame } from "@/components/hud/HudFrame";
import { PointerEffects } from "@/components/motion/PointerEffects";
import { RouteMotion } from "@/components/motion/RouteMotion";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { themeInitScript } from "@/components/providers/theme";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { profile } from "@/data/profile";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

const title = `${profile.name}, ${profile.role}`;
const description = `${profile.name} is an applied AI engineer in ${profile.location}, working on ${profile.focus}.`;

/**
 * Share images need absolute addresses. Set NEXT_PUBLIC_SITE_URL to the full
 * address of the live site, https:// included, before building it.
 */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: `%s | ${profile.name}` },
  description,
  authors: [{ name: profile.name }],
  // No title here, so each page is shared under its own title and description.
  openGraph: { type: "website", siteName: profile.name },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#05070A",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-accent="cyan"
      data-motion="full"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <a
            href="#main"
            className="fixed top-2 left-2 z-50 flex min-h-11 -translate-y-20 items-center bg-accent px-4 font-medium text-void focus:translate-y-0"
          >
            Skip to content
          </a>
          <SiteStage />
          <PointerEffects />
          <HudFrame />
          <SmoothScrollProvider>
            <div className="pt-(--hud-top) pb-(--hud-bottom) pl-(--hud-left)">
              <RouteMotion>{children}</RouteMotion>
              <SiteFooter />
            </div>
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
