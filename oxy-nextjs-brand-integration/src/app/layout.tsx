import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "oxy — Learn • Build • Grow", template: "%s | oxy" },
  description: "Explore Technology, AI, Cybersecurity, and Programming with oxy.",
  applicationName: "oxy",
  icons: {
    icon: [
      { url: "/brand/oxy-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/oxy-pwa-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/brand/oxy-app-512.png", sizes: "512x512", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "oxy",
    title: "oxy — Learn • Build • Grow",
    description: "Technology, AI, Cybersecurity, and Programming.",
    images: [{ url: "/brand/oxy-og-1200x630.png", width: 1200, height: 630, alt: "oxy — Learn • Build • Grow" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "oxy — Learn • Build • Grow",
    description: "Technology, AI, Cybersecurity, and Programming.",
    images: ["/brand/oxy-og-1200x630.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#07152f",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
