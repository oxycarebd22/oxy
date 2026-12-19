"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { login } from "@/lib/services";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Shield,
  AlertCircle,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallbackUrl = searchParams.get("callbackUrl") || "/admin";
  const callbackUrl = isSafeRedirectUrl(rawCallbackUrl) ? rawCallbackUrl : "/admin";

  const [formData, setFormData] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState<Partial<typeof formData>>({});
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = () => {
    const newErrors: Partial<typeof formData> = {};
    if (!formData.username.trim()) newErrors.username = "Username is required";
    if (!formData.password) newErrors.password = "Password is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError("");

    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await login(formData.username, formData.password);
      // Set tokens as cookies so the middleware can validate admin access.
      // httpOnly cannot be set from client-side JS; middleware reads these cookies.
      const maxAgeAccess = 60 * 30;
      const maxAgeRefresh = 60 * 60 * 24 * 7;
      const isSecure =
        typeof window !== "undefined" && window.location.protocol === "https:";
      document.cookie = `access_token=${response.access_token}; Max-Age=${maxAgeAccess}; Path=/admin; SameSite=${isSecure ? "Strict" : "Lax"}${isSecure ? "; Secure" : ""}`;
      document.cookie = `refresh_token=${response.refresh_token}; Max-Age=${maxAgeRefresh}; Path=/admin; SameSite=${isSecure ? "Strict" : "Lax"}${isSecure ? "; Secure" : ""}`;
      localStorage.setItem(
        "user",
        JSON.stringify({
          username: response.username,
          role: response.role,
        }),
      );
      router.push(callbackUrl);
      router.refresh();
    } catch (err) {
      setGeneralError(
        err instanceof Error
          ? err.message
          : "Login failed. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-oxy-navy-950 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <svg
              className="h-10 w-10"
              viewBox="0 0 32 32"
              fill="none"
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
            <span className="text-2xl font-bold bg-gradient-to-r from-oxy-cyan-400 to-oxy-violet-500 bg-clip-text text-transparent">
              oxy Admin
            </span>
          </Link>
          <h1 className="text-3xl font-bold mb-2">Sign In</h1>
          <p className="text-oxy-muted">
            Enter your credentials to access the admin panel
          </p>
        </div>

        <div className="card">
          {generalError && (
            <div
              className="mb-6 p-4 rounded-lg bg-red-600/20 border border-red-600/30 flex items-start gap-3"
              role="alert"
            >
              <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-300 font-medium">Login Failed</p>
                <p className="text-sm text-red-400">{generalError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Username"
              type="text"
              name="username"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              error={errors.username}
              placeholder="Enter your username"
              autoComplete="username"
              required
              disabled={loading}
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                error={errors.password}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                disabled={loading}
              />
              <button
                type="button"
                className="absolute right-3 top-[35px] text-oxy-muted hover:text-oxy-text"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={loading}
              disabled={loading}
            >
              <Shield className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-oxy-border space-y-3 text-sm text-oxy-muted">
            <p className="text-xs">
              <AlertCircle className="h-3 w-3 inline mr-1" />
              Change default credentials before any production deployment!
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-oxy-muted">
          <Link href="/" className="hover:text-oxy-cyan-400">
            ← Back to site
          </Link>
        </p>
      </div>
    </div>
  );
}

function isSafeRedirectUrl(url: string): boolean {
  if (!url) return false;
  // Reject absolute URLs with a protocol and protocol-relative URLs.
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) return false;
  if (url.startsWith("//")) return false;
  // Only same-origin relative paths are allowed.
  return url.startsWith("/");
}
