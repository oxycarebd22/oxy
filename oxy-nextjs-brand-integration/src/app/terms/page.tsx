import { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getSite } from "@/lib/services";
import type { Site } from "@/lib/types";
import { ChevronLeft, FileText, Shield, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service governing the use of oxy websites and services.",
};

interface TermsPageProps {
  site: Site;
}

export default function TermsPage({ site }: TermsPageProps) {
  const lastUpdated = "December 18, 2024";
  const effectiveDate = "December 18, 2024";

  const sections = [
    {
      id: "acceptance",
      title: "1. Acceptance of Terms",
      content: (
        <>
          <p>By accessing and using oxy websites ("Sites"), you accept and agree to be bound by these Terms of Service ("Terms") and our Privacy Policy. If you do not agree, please do not use the Sites.</p>
          <p>We reserve the right to modify these Terms at any time. Changes are effective immediately upon posting. Your continued use constitutes acceptance of the modified Terms.</p>
        </>
      ),
    },
    {
      id: "use-license",
      title: "2. Use License",
      content: (
        <>
          <h4>Permission</h4>
          <p>We grant you a limited, non-exclusive, non-transferable, revocable license to access and use the Sites for personal, non-commercial purposes.</p>

          <h4>Restrictions</h4>
          <p>You may not:</p>
          <ul>
            <li>Copy, modify, distribute, or create derivative works of our content without permission</li>
            <li>Use automated systems to scrape or extract content</li>
            <li>Attempt to gain unauthorized access to any part of the Sites</li>
            <li>Interfere with the security or integrity of the Sites</li>
            <li>Use the Sites for any unlawful purpose</li>
            <li>Transmit viruses, malware, or harmful code</li>
          </ul>
        </>
      ),
    },
    {
      id: "intellectual-property",
      title: "3. Intellectual Property",
      content: (
        <>
          <p>All content on the Sites (articles, graphics, logos, code samples, etc.) is owned by or licensed to oxy and protected by copyright, trademark, and other intellectual property laws.</p>
          <p>Code samples and technical examples may be used in your own projects under the MIT License unless otherwise specified. Attribution is appreciated but not required for code samples.</p>
          <p>Articles and written content may not be republished without explicit written permission. Excerpts up to 200 words may be quoted with proper attribution and a link to the source.</p>
        </>
      ),
    },
    {
      id: "user-content",
      title: "4. User Content",
      content: (
        <>
          <p>If you submit content (comments, contact forms, etc.), you grant us a worldwide, royalty-free, perpetual license to use, modify, and display that content in connection with the Sites.</p>
          <p>You represent that you own or have rights to any content you submit and that it does not violate any third-party rights.</p>
          <p>We reserve the right to remove any user content that violates these Terms or is otherwise objectionable.</p>
        </>
      ),
    },
    {
      id: "adsense",
      title: "5. Advertising and AdSense",
      content: (
        <>
          <p>The Sites may display advertisements, including Google AdSense. Ad providers may use cookies to serve personalized ads based on your visit history.</p>
          <p>We do not control third-party ad networks' data practices. Please review their privacy policies. You can opt out of personalized ads via <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ad Settings</a>.</p>
          <p>Clicking on ads is at your own discretion. We are not responsible for third-party advertiser content or practices.</p>
        </>
      ),
    },
    {
      id: "disclaimer",
      title: "6. Disclaimers",
      content: (
        <>
          <p><strong>The Sites are provided "as is" and "as available" without warranties of any kind.</strong> We do not warrant that:</p>
          <ul>
            <li>The Sites will be uninterrupted, secure, or error-free</li>
            <li>Content is accurate, complete, or current</li>
            <li>Defects will be corrected</li>
            <li>The Sites are free from viruses or harmful components</li>
          </ul>
          <p>Technical content is for educational purposes only. Always verify information and test code in a safe environment before production use. We are not liable for any damages resulting from use of the Sites.</p>
        </>
      ),
    },
    {
      id: "limitation",
      title: "7. Limitation of Liability",
      content: (
        <>
          <p>To the maximum extent permitted by law, oxy and its contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, or business opportunities, arising from your use of the Sites.</p>
          <p>Our total liability shall not exceed the amount you paid us (if any) or $100, whichever is greater.</p>
        </>
      ),
    },
    {
      id: "indemnification",
      title: "8. Indemnification",
      content: (
        <>
          <p>You agree to indemnify and hold harmless oxy, its contributors, and affiliates from any claims, damages, or expenses (including legal fees) arising from your use of the Sites, violation of these Terms, or infringement of any third-party rights.</p>
        </>
      ),
    },
    {
      id: "termination",
      title: "9. Termination",
      content: (
        <>
          <p>We may terminate or suspend your access to the Sites at any time, without notice, for conduct that violates these Terms or is harmful to others. Upon termination, your license to use the Sites ends immediately.</p>
        </>
      ),
    },
    {
      id: "governing-law",
      title: "10. Governing Law",
      content: (
        <>
          <p>These Terms are governed by the laws of the jurisdiction where oxy is established, without regard to conflict of law principles. Disputes shall be resolved in the courts of that jurisdiction.</p>
        </>
      ),
    },
    {
      id: "contact",
      title: "11. Contact Us",
      content: (
        <>
          <p>Questions about these Terms? Contact us at legal@oxy.example or through our <Link href="/contact">contact form</Link>.</p>
        </>
      ),
    },
  ];

  return (
    <MainLayout>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000" },
          { name: "Terms of Service", url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/terms` },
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
              <li className="text-oxy-text font-medium" aria-current="page">Terms of Service</li>
            </ol>
          </nav>

          <header className="mb-12">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">Terms of Service</h1>
            <div className="flex flex-wrap gap-4 text-sm text-oxy-muted">
              <span>Last Updated: {lastUpdated}</span>
              <span>Effective Date: {effectiveDate}</span>
            </div>
          </header>

          <div className="prose-custom space-y-12">
            {sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-20">
                <h2 className="text-2xl font-bold mb-4">{section.title}</h2>
                <div>{section.content}</div>
              </section>
            ))}
          </div>

          <footer className="mt-16 pt-8 border-t border-oxy-border">
            <div className="bg-oxy-navy-800/50 rounded-xl p-6">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Key Points Summary
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2 text-green-400"><CheckCircle className="h-4 w-4" /> Content for educational purposes only</li>
                <li className="flex items-center gap-2 text-green-400"><CheckCircle className="h-4 w-4" /> Code samples under MIT License</li>
                <li className="flex items-center gap-2 text-red-400"><XCircle className="h-4 w-4" /> No warranty or liability for damages</li>
                <li className="flex items-center gap-2 text-red-400"><XCircle className="h-4 w-4" /> No scraping or automated extraction</li>
                <li className="flex items-center gap-2 text-yellow-400"><AlertTriangle className="h-4 w-4" /> Third-party ads may use cookies</li>
              </ul>
            </div>
          </footer>
        </div>
      </article>
    </MainLayout>
  );
}