"use client";

import { renderMarkdownToReact } from "@/lib/markdown";

interface ArticleContentProps {
  content: string;
  contentFormat: "markdown" | "html";
  className?: string;
}

export function ArticleContent({
  content,
  contentFormat,
  className,
}: ArticleContentProps) {
  if (contentFormat === "html") {
    return (
      <div
        className={cn("prose-custom", className)}
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  return (
    <div
      className={cn("prose-custom", className)}
      dangerouslySetInnerHTML={renderMarkdownToReact(content)}
    />
  );
}

function cn(...inputs: (string | undefined | null | false)[]) {
  return inputs.filter(Boolean).join(" ");
}
