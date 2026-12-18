import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import { ChevronLeft, Shield, User, Eye, Database, Globe, Mail, Cookie, Trash2, Lock } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "oxy's privacy policy explaining how we collect, use, and protect your personal information.",
};

interface PrivacyPageProps {
  site: Site;
}

export default function PrivacyPage({ site }: PrivacyPageProps) {
  const lastUpdated = "December 18, 2024";
  const effectiveDate = "December 18, 2024";

  const sections = [
    {
      id: "introduction",
      title: "1. Introduction",
      content: (
        <>
          <p>Welcome to oxy ("we", "our", "us"). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our websites and use our services.</p>
          <p>Please read this privacy policy carefully. If you do not agree with the terms of this privacy policy, please do not access the sites.</p>
        </>
      ),
    },
    {
      id: "information-collected",
      title: "2. Information We Collect",
      content: (
        <>
          <h4>Personal Information</h4>
          <p>We may collect personal information that you voluntarily provide to us when you:</p>
          <ul>
            <li>Subscribe to our newsletter</li>
            <li>Contact us through our contact form</li>
            <li>Create an account (admin users only)</li>
            <li>Leave comments (if enabled)</li>
          </ul>
          <p>This may include your name, email address, and any content you submit.</p>

          <h4>Automatically Collected Information</h4>
          <p>When you visit our sites, we automatically collect certain information about your device and usage:</p>
          <ul>
            <li>IP address and geolocation (country/city level)</li>
            <li>Browser type and version</li>
            <li>Operating system</li>
            <li>Pages visited and time spent</li>
            <li>Referrer information</li>
          </ul>
          <p>We use cookies and similar tracking technologies to collect this information.</p>
        </>
      ),
    },
    {
      id: "cookies",
      title: "3. Cookies and Tracking Technologies",
      content: (
        <>
          <p>We use cookies to enhance your experience, analyze site traffic, and personalize content. Types of cookies we use:</p>
          <ul>
            <li><strong>Essential Cookies:</strong> Required for the site to function properly</li>
            <li><strong>Analytics Cookies:</strong> Help us understand how visitors interact with our content</li>
            <li><strong>Preference Cookies:</strong> Remember your settings (theme, language, etc.)</li>
          </ul>
          <p>You can control cookies through your browser settings. Disabling essential cookies may affect site functionality.</p>
        </>
      ),
    },
    {
      id: "use-of-information",
      title: "4. How We Use Your Information",
      content: (
        <>
          <p>We use the information we collect to:</p>
          <ul>
            <li>Provide and maintain our services</li>
            <li>Send newsletters (with your consent)</li>
            <li>Respond to your inquiries</li>
            <li>Improve our content and user experience</li>
            <li>Analyze site traffic and usage patterns</li>
            <li>Detect and prevent fraud and abuse</li>
            <li>Comply with legal obligations</li>
          </ul>
        </>
      ),
    },
    {
      id: "sharing",
      title: "5. Information Sharing",
      content: (
        <>
          <p>We do not sell your personal information. We may share information in the following circumstances:</p>
          <ul>
            <li><strong>Service Providers:</strong> Third parties who perform services on our behalf (analytics, email delivery, hosting)</li>
            <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
            <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets</li>
            <li><strong>With Consent:</strong> When you give us explicit permission</li>
          </ul>
          <p>Our analytics provider (Google Analytics) may collect data per their privacy policy.</p>
        </>
      ),
    },
    {
      id: "data-security",
      title: "6. Data Security",
      content: (
        <>
          <p>We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the Internet or electronic storage is 100% secure.</p>
        </>
      ),
    },
    {
      id: "your-rights",
      title: "7. Your Rights",
      content: (
        <>
          <p>Depending on your location, you may have the following rights:</p>
          <ul>
            <li>Access your personal data</li>
            <li>Request correction of inaccurate data</li>
            <li>Request deletion of your data</li>
            <li>Restrict or object to processing</li>
            <li>Data portability</li>
            <li>Withdraw consent (where processing is based on consent)</li>
            <li>Lodge a complaint with a supervisory authority</li>
          </ul>
          <p>To exercise these rights, contact us at privacy@oxy.example.</p>
        </>
      ),
    },
    {
      id: "children",
      title: "8. Children's Privacy",
      content: (
        <>
          <p>Our sites are not directed to children under 13 (or 16 in some jurisdictions). We do not knowingly collect personal information from children. If you believe we have collected information from a child, contact us immediately.</p>
        </>
      ),
    },
    {
      id: "third-party",
      title: "9. Third-Party Links",
      content: (
        <>
          <p>Our sites may contain links to third-party websites. We are not responsible for the privacy practices of those sites. We encourage you to read their privacy policies.</p>
        </>
      ),
    },
    {
      id: "changes",
      title: "10. Changes to This Policy",
      content: (
        <>
          <p>We may update this Privacy Policy from time to time. The updated version will be indicated by the "Last Updated" date at the top. We encourage you to review this policy periodically.</p>
        </>
      ),
    },
    {
      id: "contact",
      title: "11. Contact Us",
      content: (
        <>
          <p>If you have questions about this Privacy Policy, contact us:</p>
          <ul>
            <li>Email: privacy@oxy.example</li>
            <li>Contact Form: <Link href="/contact">/contact</Link></li>
          </ul>
        </>
      ),
    },
  ];

  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000" },
          { name: "Privacy Policy", url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/privacy` },
        ]}
      />

      <article className="py-16 lg:py-24">
        <div className="oxy-container max-w-3xl">
          <nav className="mb-8" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-oxy-muted">
              <li className="flex items-center gap-2">
                <Link href="/" className="hover:text-oxy-cyan-400">Home</Link>
                <ChevronLeft className="h-4 w-4" />
              </li>
              <li className="text-oxy-text font-medium" aria-current="page">Privacy Policy</li>
            </ol>
          </nav>

          <header className="mb-12">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">Privacy Policy</h1>
            <div className="flex flex-wrap gap-4 text-sm text-oxy-muted">
              <span>Last Updated: {lastUpdated}</span>
              <span>Effective Date: {effectiveDate}</span>
            </div>
          </header>

          <nav className="mb-12 hidden lg:block" aria-label="Table of Contents">
            <h3 className="font-semibold mb-4">Table of Contents</h3>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {sections.map((section) => (
                <li key={section.id}>
                  <Link href={`#${section.id}`} className="text-oxy-muted hover:text-oxy-cyan-400">
                    {section.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="prose-custom space-y-12">
            {sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-20">
                <h2 className="text-2xl font-bold mb-4">{section.title}</h2>
                <div>{section.content}</div>
              </section>
            ))}
          </div>

          <footer className="mt-16 pt-8 border-t border-oxy-border">
            <p className="text-oxy-muted text-center">
              Questions? Contact us at <a href="mailto:privacy@oxy.example" className="underline hover:text-oxy-cyan-400">privacy@oxy.example</a>
            </p>
          </footer>
        </div>
      </article>
    </MainLayout>
  );
}