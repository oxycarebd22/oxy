import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SignJWT, jwtVerify } from "jose";

const PUBLIC_PATHS = ["/admin/login", "/api/auth"];
const ADMIN_PATHS = ["/admin"];

const CSRF_SECRET = new TextEncoder().encode(
  process.env.CSRF_SECRET || "dev-csrf-secret-change-in-production-32chars",
);

async function generateCsrfToken(): Promise<string> {
  return new SignJWT({ csrf: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(CSRF_SECRET);
}

async function verifyCsrfToken(token: string): Promise<boolean> {
  try {
    await jwtVerify(token, CSRF_SECRET);
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("access_token")?.value || "";
  const refreshToken = request.cookies.get("refresh_token")?.value || "";
  const csrfToken = request.cookies.get("csrf_token")?.value || "";

  const isPublicPath = PUBLIC_PATHS.some((path) => pathname.startsWith(path));
  const isAdminPath = ADMIN_PATHS.some((path) => pathname.startsWith(path));
  const isApiRoute = pathname.startsWith("/api/");
  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(
    request.method,
  );

  // Generate CSRF token if missing
  const response = NextResponse.next();
  if (!csrfToken) {
    const newCsrfToken = await generateCsrfToken();
    response.cookies.set("csrf_token", newCsrfToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60, // 1 hour
      path: "/",
    });
  }

  // Verify CSRF for admin mutations
  if (isAdminPath && isMutation && !isPublicPath) {
    const headerCsrf = request.headers.get("x-csrf-token");
    const cookieCsrf = request.cookies.get("csrf_token")?.value;
    if (!headerCsrf || !cookieCsrf || headerCsrf !== cookieCsrf) {
      // For API routes, return 403
      if (isApiRoute) {
        return new NextResponse(
          JSON.stringify({ error: "Invalid CSRF token" }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" },
          },
        );
      }
      // For pages, redirect to login
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("error", "csrf");
      return NextResponse.redirect(loginUrl);
    }
  }

  if (isAdminPath && !isPublicPath) {
    if (!token) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (pathname === "/admin/login" && token) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // Set secure cookies for tokens
  if (token) {
    response.cookies.set("access_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NEXT_PUBLIC_COOKIE_SAMESITE === "strict" ? "strict" : "lax",
      maxAge: 60 * 30,
      path: "/admin",
    });
  }

  if (refreshToken) {
    response.cookies.set("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NEXT_PUBLIC_COOKIE_SAMESITE === "strict" ? "strict" : "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/admin",
    });
  }

  // Add security headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "geolocation=(), microphone=(), camera=()",
  );

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/admin/login", "/api/:path*"],
};
