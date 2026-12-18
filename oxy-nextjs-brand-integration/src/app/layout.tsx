import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "optional",
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
  preload: false,
  fallback: ["system-ui", "sans-serif"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "oxy — Learn • Build • Grow",
    template: "%s | oxy",
  },
  description: "Explore Technology, AI, Cybersecurity, and Programming with oxy.",
  applicationName: "oxy",
  keywords: ["technology", "AI", "cybersecurity", "programming", "software engineering", "tutorials"],
  authors: [{ name: "oxy Editorial Team" }],
  creator: "oxy",
  publisher: "oxy",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/brand/oxy-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/oxy-pwa-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/brand/oxy-app-512.png", sizes: "512x512", type: "image/png" }],
    other: [{ rel: "icon", url: "/brand/oxy-logo.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "oxy",
    title: "oxy — Learn • Build • Grow",
    description: "Explore Technology, AI, Cybersecurity, and Programming with oxy.",
    images: [
      {
        url: "/brand/oxy-og-1200x630.png",
        width: 1200,
        height: 630,
        alt: "oxy — Learn • Build • Grow",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "oxy — Learn • Build • Grow",
    description: "Technology, AI, Cybersecurity, and Programming.",
    images: ["/brand/oxy-og-1200x630.png"],
    creator: "@oxy",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#07152f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-oxy-navy-950 text-oxy-text">
        {children}
      </body>
    </html>
  );
}