import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Advertise",
  description:
    "Advertising opportunities on oxy. Reach developers, engineers, and technology professionals.",
};

export default async function AdvertisePage() {
  const site = await getSite();

  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          {
            name: "Home",
            url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
          },
          {
            name: "Advertise",
            url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/advertise`,
          },
        ]}
      />

      <section className="py-16 lg:py-24 border-b border-oxy-border">
        <div className="oxy-container max-w-4xl">
          <nav className="mb-8" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-oxy-muted">
              <li className="flex items-center gap-2">
                <Link href="/" className="hover:text-oxy-cyan-400">
                  Home
                </Link>
                <ChevronLeft className="h-4 w-4" />
              </li>
              <li className="text-oxy-text font-medium" aria-current="page">
                Advertise
              </li>
            </ol>
          </nav>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
            Advertise with oxy
          </h1>
          <p className="text-xl text-oxy-muted leading-relaxed mb-10 max-w-3xl">
            Reach a highly engaged audience of developers, AI engineers,
            cybersecurity professionals, and technology decision-makers across
            our network of educational publishing sites.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="oxy-container max-w-5xl mx-auto">
          <div className="grid gap-8 lg:grid-cols-3">
            <Card className="p-6">
              <h3 className="font-semibold text-oxy-text mb-2">Audience</h3>
              <p className="text-oxy-muted text-sm mb-4">
                Software engineers, AI/ML practitioners, security researchers,
                and technical leaders.
              </p>
              <ul className="space-y-2 text-sm text-oxy-muted">
                <li>AI Engineering & RAG</li>
                <li>Cybersecurity & Defensive Security</li>
                <li>Programming & Software Architecture</li>
                <li>Local AI & Open Models</li>
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold text-oxy-text mb-2">Ad Formats</h3>
              <p className="text-oxy-muted text-sm mb-4">
                Display advertising and sponsored content integrated into
                article pages.
              </p>
              <ul className="space-y-2 text-sm text-oxy-muted">
                <li>Sidebar display ads</li>
                <li>In-article placements</li>
                <li>Newsletter sponsorships</li>
              </ul>
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold text-oxy-text mb-2">Get Started</h3>
              <p className="text-oxy-muted text-sm mb-4">
                Contact our advertising team to discuss rates, availability, and
                campaign requirements.
              </p>
              <Link
                href="/contact"
                className="btn-primary inline-block w-full text-center"
              >
                Advertising Inquiry
              </Link>
            </Card>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}

function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={[
        "bg-oxy-navy-900/80 border border-oxy-border rounded-xl p-6",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
