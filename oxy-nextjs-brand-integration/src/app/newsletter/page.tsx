import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import NewsletterClient from "./NewsletterClient";

export const metadata: Metadata = {
  title: "Newsletter",
  description:
    "Subscribe to the oxy newsletter for the latest articles delivered to your inbox.",
};

export default async function NewsletterPage() {
  const site = await getSite();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "Newsletter", url: `${siteUrl}/newsletter` },
        ]}
      />

      <section className="py-16 lg:py-24 border-b border-oxy-border">
        <div className="oxy-container max-w-2xl mx-auto text-center">
          <nav className="mb-8" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-oxy-muted justify-center">
              <li className="flex items-center gap-2">
                <Link href="/" className="hover:text-oxy-cyan-400">
                  Home
                </Link>
                <ChevronLeft className="h-4 w-4" />
              </li>
              <li className="text-oxy-text font-medium" aria-current="page">
                Newsletter
              </li>
            </ol>
          </nav>

          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Stay Updated</h2>
          <p className="text-xl text-oxy-muted mb-10">
            Get the latest articles delivered straight to your inbox. No spam,
            unsubscribe anytime.
          </p>

          <NewsletterClient />
        </div>
      </section>
    </MainLayout>
  );
}
