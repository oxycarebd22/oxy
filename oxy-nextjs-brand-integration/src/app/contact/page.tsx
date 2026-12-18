import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import { ChevronLeft, Mail, MessageSquare, MapPin, Clock, Github, Twitter, Linkedin } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the oxy team. We welcome feedback, corrections, and collaboration inquiries.",
};

interface ContactPageProps {
  site: Site;
}

export default function ContactPage({ site }: ContactPageProps) {
  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000" },
          { name: "Contact", url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/contact` },
        ]}
      />

      <section className="py-16 lg:py-24 border-b border-oxy-border">
        <div className="oxy-container max-w-4xl">
          <nav className="mb-8" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-oxy-muted">
              <li className="flex items-center gap-2">
                <Link href="/" className="hover:text-oxy-cyan-400">Home</Link>
                <ChevronLeft className="h-4 w-4" />
              </li>
              <li className="text-oxy-text font-medium" aria-current="page">Contact</li>
            </ol>
          </nav>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">Contact Us</h1>
          <p className="text-xl text-oxy-muted leading-relaxed mb-10 max-w-3xl">
            We'd love to hear from you. Whether you have feedback, found an error, or want to collaborate,
            reach out through any of the channels below.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="oxy-container">
          <div className="grid gap-8 lg:grid-cols-2 max-w-5xl mx-auto">
            <div>
              <h2 className="text-2xl font-bold mb-6">Send a Message</h2>
              <form className="space-y-6" action="/api/contact" method="POST">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="label">Name</label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      className="input"
                      required
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="label">Email</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      className="input"
                      required
                      placeholder="your@email.com"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="subject" className="label">Subject</label>
                  <select id="subject" name="subject" className="input" required>
                    <option value="">Select a topic</option>
                    <option value="feedback">Feedback & Suggestions</option>
                    <option value="correction">Content Correction</option>
                    <option value="collaboration">Collaboration / Guest Post</option>
                    <option value="advertising">Advertising Inquiry</option>
                    <option value="technical">Technical Issue</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="message" className="label">Message</label>
                  <textarea
                    id="message"
                    name="message"
                    rows={6}
                    className="input min-h-[150px] resize-y"
                    required
                    placeholder="Tell us more..."
                  />
                </div>
                <button type="submit" className="btn-primary w-full sm:w-auto">
                  Send Message
                </button>
              </form>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-6">Other Ways to Connect</h2>
              <div className="space-y-4">
                <a
                  href="mailto:hello@oxy.example"
                  className="flex items-center gap-4 p-4 card group"
                >
                  <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-oxy-blue-600/20 flex items-center justify-center">
                    <Mail className="h-6 w-6 text-oxy-blue-400 group-hover:text-oxy-blue-300 transition-colors" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-oxy-text">Email</h3>
                    <p className="text-oxy-muted text-sm">hello@oxy.example</p>
                    <p className="text-xs text-oxy-muted">Response within 24-48 hours</p>
                  </div>
                </a>

                <a
                  href="https://github.com/oxy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 p-4 card group"
                >
                  <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-oxy-violet-500/20 flex items-center justify-center">
                    <Github className="h-6 w-6 text-oxy-violet-400 group-hover:text-oxy-violet-300 transition-colors" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-oxy-text">GitHub</h3>
                    <p className="text-oxy-muted text-sm">Report issues or contribute</p>
                  </div>
                </a>

                <a
                  href="https://twitter.com/oxy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 p-4 card group"
                >
                  <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-oxy-cyan-400/20 flex items-center justify-center">
                    <Twitter className="h-6 w-6 text-oxy-cyan-400 group-hover:text-oxy-cyan-300 transition-colors" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-oxy-text">Twitter</h3>
                    <p className="text-oxy-muted text-sm">@oxy for updates</p>
                  </div>
                </a>

                <div className="flex items-center gap-4 p-4 card">
                  <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-oxy-blue-700/20 flex items-center justify-center">
                    <Clock className="h-6 w-6 text-oxy-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-oxy-text">Response Time</h3>
                    <p className="text-oxy-muted text-sm">Usually within 1-2 business days</p>
                    <p className="text-xs text-oxy-muted">Mon-Fri, 9am-5pm UTC</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-oxy-navy-900/50 border-y border-oxy-border">
        <div className="oxy-container max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4">Before You Contact</h2>
          <ul className="space-y-3 text-left max-w-md mx-auto text-oxy-muted">
            <li className="flex items-start gap-2">
              <span className="flex-shrink-0 h-5 w-5 rounded bg-oxy-blue-600/20 flex items-center justify-center text-oxy-blue-400">1</span>
              Check our <Link href="/articles" className="underline hover:text-oxy-cyan-400">articles</Link> for answers to common questions
            </li>
            <li className="flex items-start gap-2">
              <span className="flex-shrink-0 h-5 w-5 rounded bg-oxy-blue-600/20 flex items-center justify-center text-oxy-blue-400">2</span>
              Review the <Link href="/faq" className="underline hover:text-oxy-cyan-400">FAQ</Link> (coming soon)
            </li>
            <li className="flex items-start gap-2">
              <span className="flex-shrink-0 h-5 w-5 rounded bg-oxy-blue-600/20 flex items-center justify-center text-oxy-blue-400">3</span>
              For content corrections, include the article URL and specific section
            </li>
            <li className="flex items-start gap-2">
              <span className="flex-shrink-0 h-5 w-5 rounded bg-oxy-blue-600/20 flex items-center justify-center text-oxy-blue-400">4</span>
              For security issues, email security@oxy.example directly
            </li>
          </ul>
        </div>
      </section>
    </MainLayout>
  );
}