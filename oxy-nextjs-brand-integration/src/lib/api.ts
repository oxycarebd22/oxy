export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";
export const SITE_KEY = process.env.NEXT_PUBLIC_SITE_KEY ?? "ai-tech";

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )access_token=([^;]*)/);
  return match ? match[1] : null;
}

function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )refresh_token=([^;]*)/);
  return match ? match[1] : null;
}

function setAccessToken(token: string, maxAge: number) {
  if (typeof window === "undefined") return;
  const isSecure = window.location.protocol === "https:";
  document.cookie = `access_token=${token}; Max-Age=${maxAge}; Path=/admin; SameSite=${isSecure ? "Strict" : "Lax"}${isSecure ? "; Secure" : ""}`;
}

async function performRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Site-Key": SITE_KEY,
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!response.ok) return null;

    const data = await response.json();
    if (data.access_token) {
      setAccessToken(data.access_token, 60 * 30);
      return data.access_token;
    }
    return null;
  } catch {
    return null;
  }
}

async function getValidAccessToken(): Promise<string | null> {
  let token = getAccessToken();
  if (token) return token;

  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = performRefresh();
  const newToken = await refreshPromise;
  isRefreshing = false;
  refreshPromise = null;
  return newToken;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  headers.set("X-Site-Key", SITE_KEY);

  const isAuthenticated =
    endpoint.startsWith("/admin/") || endpoint.startsWith("/auth/");
  const token = isAuthenticated ? await getValidAccessToken() : null;
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const isPrivate =
    endpoint.startsWith("/admin/") || endpoint.startsWith("/auth/");
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    cache: isPrivate ? "no-store" : "force-cache",
  });

  // Handle 401: try refreshing the token once and retry
  if (response.status === 401 && isAuthenticated) {
    const newToken = await getValidAccessToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      const retryResponse = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
        cache: "no-store",
      });
      if (retryResponse.ok) {
        if (retryResponse.status === 204) {
          return undefined as T;
        }
        return retryResponse.json();
      }
    }
    // Refresh failed or retry failed - clear auth state
    if (typeof window !== "undefined") {
      document.cookie = "access_token=; Max-Age=0; Path=/admin";
      document.cookie = "refresh_token=; Max-Age=0; Path=/admin";
      localStorage.removeItem("user");
    }
    throw new Error("Session expired. Please log in again.");
  }

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail ?? `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export const api = {
  get: <T>(endpoint: string) => apiFetch<T>(endpoint, { method: "GET" }),
  post: <T>(endpoint: string, data: unknown) =>
    apiFetch<T>(endpoint, { method: "POST", body: JSON.stringify(data) }),
  patch: <T>(endpoint: string, data: unknown) =>
    apiFetch<T>(endpoint, { method: "PATCH", body: JSON.stringify(data) }),
  delete: <T>(endpoint: string) => apiFetch<T>(endpoint, { method: "DELETE" }),
};
