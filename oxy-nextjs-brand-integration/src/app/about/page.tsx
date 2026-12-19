import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import {
  ChevronLeft,
  Users,
  Target,
  BookOpen,
  Code,
  Shield,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about oxy's mission to provide practical, high-quality content for developers and engineers.",
};

const values = [
  {
    icon: Target,
    title: "Quality First",
    description:
      "Every article is thoroughly researched, technically accurate, and practically useful.",
  },
  {
    icon: BookOpen,
    title: "Education Focused",
    description:
      "We prioritize learning outcomes over clicks. Content is structured for comprehension.",
  },
  {
    icon: Code,
    title: "Developer Centric",
    description:
      "Written by practitioners who use these technologies daily in production environments.",
  },
  {
    icon: Shield,
    title: "Security Minded",
    description:
      "Cybersecurity content follows responsible disclosure and defensive education principles.",
  },
  {
    icon: Zap,
    title: "Performance Oriented",
    description:
      "Fast, accessible, and optimized for the best reading experience on any device.",
  },
  {
    icon: Users,
    title: "Community Driven",
    description:
      "Open to feedback, corrections, and contributions from our reader community.",
  },
];

const team = [
  {
    name: "Editorial Team",
    role: "Content Strategy & Quality",
    bio: "Experienced technical writers and editors ensuring accuracy and clarity.",
  },
  {
    name: "Engineering Contributors",
    role: "Technical Review & Examples",
    bio: "Senior engineers validating code samples and architecture patterns.",
  },
  {
    name: "Security Researchers",
    role: "Cybersecurity Content",
    bio: "Professionals with hands-on experience in defensive security and compliance.",
  },
  {
    name: "AI Practitioners",
    role: "AI/ML Engineering",
    bio: "Engineers building production ML systems and LLM applications.",
  },
];

export default async function AboutPage() {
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
            name: "About",
            url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/about`,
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
                About
              </li>
            </ol>
          </nav>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
            About oxy
          </h1>
          <p className="text-xl text-oxy-muted leading-relaxed mb-10 max-w-3xl">
            oxy is a multi-site educational publishing platform dedicated to
            helping developers, engineers, and security professionals level up
            their skills through practical, well-researched content.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24 border-y border-oxy-border">
        <div className="oxy-container">
          <h2 className="text-3xl font-bold text-center mb-12">Our Values</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
            {values.map((value) => (
              <Card key={value.title} variant="hover" className="text-center">
                <value.icon
                  className="h-10 w-10 mx-auto mb-4 text-oxy-cyan-400"
                  aria-hidden="true"
                />
                <h3 className="text-xl font-semibold mb-2">{value.title}</h3>
                <p className="text-oxy-muted">{value.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="oxy-container max-w-5xl">
          <h2 className="text-3xl font-bold text-center mb-12">
            Our Contributors
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((member) => (
              <Card key={member.name} variant="hover">
                <h3 className="font-semibold text-oxy-text">{member.name}</h3>
                <p className="text-sm text-oxy-cyan-400 mb-2">{member.role}</p>
                <p className="text-oxy-muted text-sm">{member.bio}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-oxy-navy-900/50 border-y border-oxy-border">
        <div className="oxy-container text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Our Sites</h2>
          <p className="text-oxy-muted mb-8">
            oxy operates multiple specialized sites, each focused on a distinct
            technical domain.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card variant="hover">
              <h3 className="font-semibold text-oxy-text mb-1">
                AI & Technology
              </h3>
              <p className="text-sm text-oxy-muted">
                LLMs, RAG, ML engineering, and applied AI
              </p>
            </Card>
            <Card variant="hover">
              <h3 className="font-semibold text-oxy-text mb-1">
                Cybersecurity
              </h3>
              <p className="text-sm text-oxy-muted">
                Defensive security, compliance, and secure coding
              </p>
            </Card>
            <Card variant="hover">
              <h3 className="font-semibold text-oxy-text mb-1">Programming</h3>
              <p className="text-sm text-oxy-muted">
                Languages, frameworks, architecture, and best practices
              </p>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="oxy-container text-center max-w-xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Get in Touch</h2>
          <p className="text-oxy-muted mb-8">
            Have feedback, corrections, or want to contribute? We&apos;d love to hear
            from you.
          </p>
          <Link href="/contact" className="btn-primary inline-block">
            Contact Us
          </Link>
        </div>
      </section>
    </MainLayout>
  );
}
