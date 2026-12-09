// Place at: app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Outfit, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { ConvexAuthNextjsServerProvider } from "@/lib/ConvexAuth";
import { cn } from "@/lib/utils";

const spaceGroteskHeading = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

// Set NEXT_PUBLIC_SITE_URL in your env (e.g. https://checkin.yourdomain.com)
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const siteName = "AWS Community Day Dharan";
const defaultTitle = "AWS Community Day Dharan | Event Check-in";
const description =
  "Check-in, QR passes and ticket downloads for AWS Community Day Dharan, organized by the AWS Student Builder Group at IOE Purwanchal Campus.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s | ${siteName}`,
  },
  description,
  applicationName: `${siteName} Check-in`,
  keywords: [
    "AWS Community Day Dharan",
    "AWS Community Day Nepal",
    "AWS Student Builder Group",
    "IOE Purwanchal Campus",
    "event check-in",
    "QR ticket",
    "Dharan",
  ],
  authors: [
    { name: "Dwaar Tech", url: "https://www.dwaar.tech/" },
    { name: "Sandip Sapkota", url: "https://thesandip.dev" },
  ],
  creator: "Sandip Sapkota",
  publisher: "Dwaar Tech",
  category: "events",
  openGraph: {
    type: "website",
    siteName,
    title: defaultTitle,
    description,
    url: "/",
    locale: "en_US",
    // Add app/opengraph-image.png (1200x630) and Next.js wires it up automatically.
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description,
  },
  // Organizer tool + personal ticket lookups: keep out of search results.
  // To make a page indexable, export its own `metadata.robots = { index: true }`.
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  appleWebApp: {
    capable: true,
    title: "Check-in",
    statusBarStyle: "default",
  },
  // Icons: drop app/icon.png and app/apple-icon.png in place and Next.js links them.
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets env(safe-area-inset-*) work on notched phones
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        outfit.variable,
        spaceGroteskHeading.variable,
      )}
    >
      <body className="flex min-h-full flex-col">
        <Suspense>
          <ConvexAuthNextjsServerProvider>
            {children}
          </ConvexAuthNextjsServerProvider>
        </Suspense>
      </body>
    </html>
  );
}
