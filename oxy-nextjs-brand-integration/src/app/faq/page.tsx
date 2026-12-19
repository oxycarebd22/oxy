import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";

const faqs = [
  {
    q: "What is oxy?",
    a: "oxy is a multi-site educational publishing platform focused on technology, AI, cybersecurity, and programming content.",
  },
  {
    q: "Who writes the articles?",
    a: "Articles are written by experienced technical writers, engineers, and security practitioners who use these technologies in production.",
  },
  {
    q: "How often is new content published?",
    a: "New articles are published regularly across all our sites. Subscribe to our newsletter for updates.",
  },
  {
    q: "Can I contribute or suggest corrections?",
    a: "Yes. Use the Contact page to send feedback, corrections, or collaboration inquiries.",
  },
  {
    q: "Is the content free?",
    a: "Yes, all articles on oxy are freely accessible. We do not use paywalls.",
  },
];

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about oxy, our content, and how to get in touch.",
};

export default async function FAQPage() {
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
            name: "FAQ",
            url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/faq`,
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
                FAQ
              </li>
            </ol>
          </nav>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
            Frequently Asked Questions
          </h1>
          <p className="text-xl text-oxy-muted leading-relaxed mb-10 max-w-3xl">
            Have a question? Find answers to common questions about oxy below.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="oxy-container max-w-3xl">
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <Card key={index} variant="default">
                <h3 className="font-semibold text-oxy-text mb-2">{faq.q}</h3>
                <p className="text-oxy-muted">{faq.a}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-oxy-navy-900/50 border-y border-oxy-border">
        <div className="oxy-container text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Still need help?</h2>
          <p className="text-oxy-muted mb-8">
            Can&apos;t find what you&apos;re looking for? We&apos;re here to help.
          </p>
          <Link href="/contact" className="btn-primary inline-block">
            Contact Us
          </Link>
        </div>
      </section>
    </MainLayout>
  );
}
