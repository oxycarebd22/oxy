import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import { ChevronLeft, Search, Home, RotateCcw } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you're looking for doesn't exist or has been moved.",
  robots: {
    index: false,
    follow: false,
  },
};

interface NotFoundPageProps {
  site: Site;
}

export default function NotFoundPage({ site }: NotFoundPageProps) {
  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          {
            name: "Home",
            url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
          },
          {
            name: "404",
            url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/404`,
          },
        ]}
      />

      <div className="flex-1 flex items-center justify-center py-20">
        <div className="oxy-container text-center">
          <nav className="mb-8" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-oxy-muted justify-center">
              <li className="flex items-center gap-2">
                <Link href="/" className="hover:text-oxy-cyan-400">
                  Home
                </Link>
                <ChevronLeft className="h-4 w-4" />
              </li>
              <li className="text-oxy-text font-medium" aria-current="page">
                404
              </li>
            </ol>
          </nav>

          <div className="max-w-md mx-auto">
            <div className="mb-8">
              <span className="text-9xl font-bold bg-gradient-to-r from-oxy-cyan-400 via-oxy-blue-500 to-oxy-violet-500 bg-clip-text text-transparent">
                404
              </span>
            </div>

            <h1 className="text-3xl font-bold mb-4">Page Not Found</h1>
            <p className="text-oxy-muted mb-8 leading-relaxed">
              Sorry, we couldn&apos;t find the page you&apos;re looking for. It might have
              been moved, deleted, or never existed.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/articles" className="btn-primary">
                <Search className="h-4 w-4 mr-2" />
                Browse Articles
              </Link>
              <Link href="/" className="btn-ghost">
                <Home className="h-4 w-4 mr-2" />
                Go Home
              </Link>
            </div>

            <div className="mt-12 p-6 bg-oxy-navy-900/50 border border-oxy-border rounded-xl">
              <h3 className="font-semibold mb-3">Common Solutions</h3>
              <ul className="space-y-2 text-sm text-oxy-muted text-left">
                <li className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4 text-oxy-cyan-400" />
                  Check the URL for typos
                </li>
                <li className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-oxy-cyan-400" />
                  Use the search to find content
                </li>
                <li className="flex items-center gap-2">
                  <Home className="h-4 w-4 text-oxy-cyan-400" />
                  Start from the homepage
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
