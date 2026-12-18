import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/Card";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, getAuthors } from "@/lib/services";
import type { Site, Author } from "@/lib/types";
import { User, ChevronRight } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Authors",
  description: "Meet the writers behind oxy articles. Experts in Technology, AI, Cybersecurity, and Programming.",
};

interface AuthorsPageProps {
  site: Site;
  authors: Author[];
}

export default function AuthorsPage({ site, authors }: AuthorsPageProps) {
  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000" },
          { name: "Authors", url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/authors` },
        ]}
      />

      <section className="py-12 lg:py-16 border-b border-oxy-border">
        <div className="oxy-container">
          <h1 className="text-3xl sm:text-4xl font-bold mb-4">Authors</h1>
          <p className="text-oxy-muted max-w-2xl">
            Our team of developers, engineers, and security researchers sharing practical knowledge.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="oxy-container">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {authors.map((author) => (
              <Link
                key={author.id}
                href={`/authors/${author.slug}`}
                className="card group"
              >
                <div className="text-center mb-4">
                  {author.avatar_url ? (
                    <Image
                      src={author.avatar_url}
                      alt={author.name}
                      width={96}
                      height={96}
                      className="mx-auto rounded-full border-2 border-oxy-border group-hover:border-oxy-cyan-400/50 transition-colors"
                    />
                  ) : (
                    <div className="mx-auto h-24 w-24 rounded-full bg-oxy-blue-600/20 flex items-center justify-center border-2 border-oxy-border group-hover:border-oxy-cyan-400/50 transition-colors">
                      <span className="text-3xl font-bold text-oxy-blue-400">{author.name.charAt(0)}</span>
                    </div>
                  )}
                </div>
                <h3 className="font-semibold text-oxy-text text-center group-hover:text-oxy-cyan-400 transition-colors">
                  {author.name}
                </h3>
                {author.bio && <p className="mt-2 text-sm text-oxy-muted text-center line-clamp-2">{author.bio}</p>}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}

import Image from "next/image";