import { marked } from "marked";
import DOMPurify from "dompurify";

marked.setOptions({
  gfm: true,
  breaks: true,
});

let sanitize: (html: string) => string;

if (typeof window !== "undefined" && typeof DOMPurify === "function") {
  sanitize = DOMPurify.sanitize;
} else {
  // Server-side fallback: strip dangerous tags without DOM
  sanitize = (html: string) =>
    html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
      .replace(/on\w+=["'][^"']*["']/gi, "")
      .replace(/javascript:/gi, "");
}

export function renderMarkdown(content: string): string {
  const html = marked.parse(content, { async: false }) as string;
  return sanitize(html);
}

export function renderMarkdownToReact(content: string) {
  const html = renderMarkdown(content);
  return { __html: html };
}
