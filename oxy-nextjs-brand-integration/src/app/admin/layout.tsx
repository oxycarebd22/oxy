"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  Menu,
  X,
  LogOut,
  User,
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  Image as ImageIcon,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

const adminNavigation = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Articles", href: "/admin/articles", icon: FileText },
  { name: "Authors", href: "/admin/authors", icon: Users },
  { name: "Categories", href: "/admin/categories", icon: Settings },
  { name: "Media", href: "/admin/media", icon: ImageIcon },
];

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(
    null,
  );
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch {
        setUser(null);
      }
    }
    setChecked(true);
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem("user");
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"}/auth/logout`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );
    } catch {
      // Ignore logout errors
    }
    router.push("/admin/login");
    router.refresh();
  };

  if (!checked) {
    return null;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-oxy-navy-950">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-oxy-navy-900 border-r border-oxy-border transform transition-transform duration-200 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Admin sidebar"
      >
        <div className="flex flex-col h-full">
          <div className="flex h-16 items-center justify-between px-4 border-b border-oxy-border">
            <Link href="/admin" className="flex items-center gap-2">
              <svg
                className="h-8 w-8"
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
              <span className="text-xl font-bold bg-gradient-to-r from-oxy-cyan-400 to-oxy-violet-500 bg-clip-text text-transparent">
                oxy Admin
              </span>
            </Link>
            <button
              className="lg:hidden p-2 rounded-lg text-oxy-muted hover:text-oxy-text hover:bg-oxy-navy-800"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav
            className="flex-1 p-4 space-y-1 overflow-y-auto"
            aria-label="Admin navigation"
          >
            {adminNavigation.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-oxy-blue-600/20 text-oxy-cyan-400"
                      : "text-oxy-muted hover:bg-oxy-navy-800 hover:text-oxy-text",
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <item.icon
                    className="h-5 w-5 flex-shrink-0"
                    aria-hidden="true"
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-oxy-border">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="h-8 w-8 rounded-full bg-oxy-blue-600/20 flex items-center justify-center">
                <User className="h-5 w-5 text-oxy-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-oxy-text truncate">
                  {user.username}
                </p>
                <p className="text-xs text-oxy-muted capitalize">{user.role}</p>
              </div>
            </div>
            <div className="relative mt-2">
              <button
                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-oxy-muted hover:text-oxy-text hover:bg-oxy-navy-800 rounded-lg transition-colors"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
              >
                <Settings className="h-5 w-5" />
                Settings
                <ChevronDown
                  className={cn(
                    "h-4 w-4 ml-auto transition-transform",
                    userMenuOpen && "rotate-180",
                  )}
                />
              </button>
              {userMenuOpen && (
                <div className="absolute bottom-full left-3 right-3 mb-1 bg-oxy-navy-900 border border-oxy-border rounded-lg shadow-lg py-1">
                  <Link
                    href="/admin/profile"
                    className="flex items-center gap-2 px-3 py-2 text-sm text-oxy-muted hover:text-oxy-text hover:bg-oxy-navy-800"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    Profile
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-oxy-navy-800"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      <div className={cn("lg:ml-64 min-h-screen", sidebarOpen && "lg:ml-0")}>
        <header className="sticky top-0 z-40 bg-oxy-navy-950/95 backdrop-blur-lg border-b border-oxy-border lg:hidden">
          <div className="flex h-16 items-center justify-between px-4">
            <button
              className="p-2 rounded-lg text-oxy-muted hover:text-oxy-text hover:bg-oxy-navy-800"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/admin" className="flex items-center gap-2">
              <span className="text-xl font-bold bg-gradient-to-r from-oxy-cyan-400 to-oxy-violet-500 bg-clip-text text-transparent">
                oxy Admin
              </span>
            </Link>
            <div className="w-10" />
          </div>
        </header>

        <main className="p-4 lg:p-8" id="admin-main-content" role="main">
          {children}
        </main>
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
