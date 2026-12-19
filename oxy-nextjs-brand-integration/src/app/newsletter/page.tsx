"use client";

import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite, subscribeNewsletter } from "@/lib/services";
import type { Site } from "@/lib/types";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export const metadata: Metadata = {
  title: "Newsletter",
  description:
    "Subscribe to the oxy newsletter for the latest articles delivered to your inbox.",
};

export default function NewsletterPage() {
  const [site, setSite] = useState<Site | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    getSite().then(setSite).catch(() => setSite(null));
  }, []);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await subscribeNewsletter(email);
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to subscribe. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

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

          {submitted ? (
            <div className="p-8 rounded-lg bg-green-600/20 border border-green-600/30 inline-block">
              <h2 className="text-2xl font-bold text-green-400 mb-2">
                Subscribed successfully
              </h2>
              <p className="text-oxy-muted">
                Thank you for subscribing to the newsletter.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-md mx-auto flex gap-2">
              <Input
                id="email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-label="Email address"
                disabled={loading}
              />
              <Button type="submit" loading={loading} disabled={loading || !email}>
                Subscribe
              </Button>
            </form>
          )}

          {error && (
            <div
              className="mt-4 p-4 rounded-lg bg-red-600/20 border border-red-600/30 text-red-300 text-sm"
              role="alert"
            >
              {error}
            </div>
          )}

          {!submitted && error === "" && (
            <p className="mt-4 text-sm text-oxy-muted">
              By subscribing, you agree to our{" "}
              <Link href="/privacy" className="underline hover:text-oxy-cyan-400">
                Privacy Policy
              </Link>
              .
            </p>
          )}
        </div>
      </section>
    </MainLayout>
  );
}
