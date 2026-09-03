import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";

import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { siteUrl } from "@/lib/site";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

// Data, labels and specs are set in mono — it is what gives the record sheets
// their instrument-readout voice.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: "Rankvow — Verified rank. Real matches.",
    template: "%s · Rankvow",
  },
  description:
    "Rankvow helps verified Apex Legends and Tekken 8 players in Lahore find real squadmates and opponents at their own rank.",
  applicationName: "Rankvow",
  manifest: "/manifest.webmanifest",
  // This link's first life is being pasted into a WhatsApp or Discord group,
  // where a bare URL reads as spam and a card reads as a real thing. The
  // poster frame is our own generated loop, so there is no footage to license.
  openGraph: {
    type: "website",
    siteName: "Rankvow",
    title: "Rankvow — Verified rank. Real matches.",
    description:
      "Verified Apex Legends and Tekken 8 players in Lahore, matched by rank and by when they actually play.",
    images: [
      {
        url: "/media/hero-poster.jpg",
        width: 960,
        height: 540,
        alt: "Rankvow",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rankvow — Verified rank. Real matches.",
    description:
      "Verified Apex Legends and Tekken 8 players in Lahore, matched by rank and by when they actually play.",
    images: ["/media/hero-poster.jpg"],
  },
  appleWebApp: {
    capable: true,
    title: "Rankvow",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#08080C",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
