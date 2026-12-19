import Link from "next/link";
import { cn } from "@/lib/utils";
import { Twitter, Github, Linkedin, Mail, Radio } from "lucide-react";

const footerLinks = {
  product: [
    { name: "Articles", href: "/articles" },
    { name: "Categories", href: "/categories" },
    { name: "Authors", href: "/authors" },
    { name: "About", href: "/about" },
  ],
  company: [
    { name: "Contact", href: "/contact" },
    { name: "Privacy", href: "/privacy" },
    { name: "Terms", href: "/terms" },
    { name: "Disclaimer", href: "/disclaimer" },
  ],
  resources: [
    { name: "RSS Feed", href: "/rss.xml" },
    { name: "Sitemap", href: "/sitemap.xml" },
    { name: "Advertise", href: "/advertise" },
  ],
};

const socialLinks = [
  { name: "Twitter", href: "https://twitter.com/oxy", icon: Twitter },
  { name: "GitHub", href: "https://github.com/oxy", icon: Github },
  {
    name: "LinkedIn",
    href: "https://linkedin.com/company/oxy",
    icon: Linkedin,
  },
  { name: "Email", href: "mailto:hello@oxy.example", icon: Mail },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="border-t border-oxy-border bg-oxy-navy-950/50"
      role="contentinfo"
    >
      <div className="oxy-container py-12 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
          <div className="col-span-2 md:col-span-1 lg:col-span-2">
            <Link
              href="/"
              className="flex items-center gap-2 mb-4"
              aria-label="oxy Home"
            >
              <svg
                className="h-8 w-8"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect
                  width="32"
                  height="32"
                  rx="8"
                  className="bg-gradient-to-br from-oxy-cyan-400 via-oxy-blue-500 to-oxy-violet-500"
                />
                <path
                  d="M16 8L22 16L16 24"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="text-xl font-bold bg-gradient-to-r from-oxy-cyan-400 to-oxy-violet-500 bg-clip-text text-transparent">
                oxy
              </span>
            </Link>
            <p className="text-oxy-muted text-sm leading-relaxed mb-6 max-w-xs">
              Explore Technology, AI, Cybersecurity, and Programming. Learn,
              build, and grow with oxy.
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-oxy-navy-800 text-oxy-muted hover:text-oxy-cyan-400 hover:bg-oxy-navy-700 transition-colors"
                  aria-label={social.name}
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Product links">
            <h3 className="font-semibold text-oxy-text mb-4">Product</h3>
            <ul className="space-y-3">
              {footerLinks.product.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-oxy-muted hover:text-oxy-cyan-400 transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company links">
            <h3 className="font-semibold text-oxy-text mb-4">Company</h3>
            <ul className="space-y-3">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-oxy-muted hover:text-oxy-cyan-400 transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Resources">
            <h3 className="font-semibold text-oxy-text mb-4">Resources</h3>
            <ul className="space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-oxy-muted hover:text-oxy-cyan-400 transition-colors flex items-center gap-2"
                  >
                    {link.name === "RSS Feed" && <Radio className="h-4 w-4" />}
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 pt-8 border-t border-oxy-border">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-oxy-muted">
              © {currentYear} oxy. All rights reserved.
            </p>
            <p className="text-sm text-oxy-muted">
              Built with Next.js, FastAPI, and PostgreSQL.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
