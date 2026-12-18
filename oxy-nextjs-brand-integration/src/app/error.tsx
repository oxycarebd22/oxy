"use client";

import { useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, RotateCcw, Home, AlertTriangle } from "lucide-react";
import Link from "next/link";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <MainLayout>
      <div className="flex-1 flex items-center justify-center py-20">
        <div className="oxy-container text-center max-w-md">
          <div className="mb-8">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-red-600/20 flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-red-400" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Something went wrong</h1>
            <p className="text-oxy-muted mb-8">
              We encountered an unexpected error. Our team has been notified.
            </p>
          </div>

          <div className="space-y-4">
            <Button onClick={reset} className="w-full sm:w-auto">
              <RotateCcw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
            <Button variant="ghost" asChild className="w-full sm:w-auto">
              <Link href="/">
                <Home className="h-4 w-4 mr-2" />
                Go Home
              </Link>
            </Button>
          </div>

          {process.env.NODE_ENV === "development" && error.digest && (
            <details className="mt-8 text-left">
              <summary className="text-sm text-oxy-muted cursor-pointer">Error Details (Development)</summary>
              <pre className="mt-4 p-4 bg-oxy-navy-900 rounded-lg text-xs text-oxy-muted overflow-auto">
                {error.message}
                {error.digest && `\nDigest: ${error.digest}`}
                {error.stack && `\nStack:\n${error.stack}`}
              </pre>
            </details>
          )}
        </div>
      </div>
    </MainLayout>
  );
}