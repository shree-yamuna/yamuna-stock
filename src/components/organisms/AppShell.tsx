/**
 * AppShell Organism Component
 *
 * Shared layout for all authenticated pages.
 * Mobile (320px+): sticky header + slide-in drawer + bottom nav bar.
 * Desktop (lg+): persistent sidebar + header.
 * iPhone safe-area aware (env(safe-area-inset-*)).
 */

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { UserProfile } from "@/core/domain/types";

interface NavItem {
  label: string;
  href: string;
  adminOnly?: boolean;
  icon: (active: boolean) => React.ReactNode;
}

interface AppShellProps {
  children: React.ReactNode;
  isAdmin: boolean;
  onLogout: () => void;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/admin/analytics",
    adminOnly: true,
    icon: (active) => (
      <svg
        className={`w-5 h-5 ${active ? "text-white" : "text-muted-foreground"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
  },
  {
    label: "Inventory",
    href: "/",
    icon: (active) => (
      <svg
        className={`w-5 h-5 ${active ? "text-white" : "text-muted-foreground"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
        />
      </svg>
    ),
  },
  {
    label: "Categories",
    href: "/categories",
    adminOnly: true,
    icon: (active) => (
      <svg
        className={`w-5 h-5 ${active ? "text-white" : "text-muted-foreground"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
        />
      </svg>
    ),
  },
  {
    label: "Users",
    href: "/admin/users",
    adminOnly: true,
    icon: (active) => (
      <svg
        className={`w-5 h-5 ${active ? "text-white" : "text-muted-foreground"}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    ),
  },
];

export function AppShell({
  children,
  isAdmin,
  onLogout,
}: AppShellProps): React.ReactElement {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Fetch session on mount to show user info
  React.useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch("/api/auth/session");
        if (res.ok) {
          const data = await res.json();
          setUserProfile(data.userProfile);
        }
      } catch (err) {
        console.error("Failed to fetch session:", err);
      }
    }
    fetchSession();
  }, []);

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const isActive = (href: string) =>
    href === "/" ? router.pathname === "/" : router.pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top Header ── */}
      <header
        className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-border"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="flex items-center justify-between h-12 px-3 sm:px-5">
          {/* Hamburger (mobile/tablet) */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-secondary transition-colors -ml-1"
            aria-label="Open menu"
          >
            <svg
              className="w-5 h-5 text-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          {/* Logo */}
          <Link href="/" className="flex items-center">
            <img
              src="/logo.png"
              alt="Yamuna"
              className="h-7 w-auto object-contain"
            />
          </Link>

          {/* User & Logout (header) */}
          <div className="flex items-center gap-2 sm:gap-4">
            {userProfile && (
              <div className="flex items-center gap-2 pr-3 sm:pr-4 border-r border-border">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-foreground truncate max-w-[100px]">
                    {userProfile.display_name ||
                      userProfile.email.split("@")[0]}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase font-medium leading-none">
                    {userProfile.role}
                  </span>
                </div>
              </div>
            )}

            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all font-inter"
              aria-label="Logout"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* ── Desktop Sidebar ── */}
        <aside className="hidden lg:flex flex-col w-52 shrink-0 border-r border-border bg-white sticky top-12 h-[calc(100vh-3rem)] overflow-y-auto">
          <nav className="flex-1 px-2 py-3 space-y-0.5">
            {visibleNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {item.icon(active)}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {userProfile && (
            <div className="px-3 py-4 border-t border-border bg-secondary/10">
              <div className="flex items-center gap-3">
                <div className="shrink-0 w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-white text-sm font-bold shadow-sm">
                  {userProfile.display_name?.charAt(0) ||
                    userProfile.email?.charAt(0)}
                </div>
                <div className="flex flex-col min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {userProfile.display_name ||
                      userProfile.email.split("@")[0]}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-emerald-500" />
                    {userProfile.email}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="px-2 py-3 border-t border-border">
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              Logout
            </button>
          </div>
        </aside>

        {/* ── Mobile Drawer ── */}
        {drawerOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              onClick={() => setDrawerOpen(false)}
            />
            <div
              className="fixed inset-y-0 left-0 z-50 w-[min(72vw,280px)] bg-white shadow-2xl flex flex-col lg:hidden"
              style={{
                paddingTop: "env(safe-area-inset-top)",
                paddingBottom: "env(safe-area-inset-bottom)",
              }}
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between px-4 h-12 border-b border-border shrink-0">
                <img
                  src="/logo.png"
                  alt="Yamuna"
                  className="h-7 w-auto object-contain"
                />
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-secondary transition-colors"
                  aria-label="Close menu"
                >
                  <svg
                    className="w-5 h-5 text-foreground"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* Nav */}
              <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
                {visibleNav.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all ${
                        active
                          ? "bg-primary text-white shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                      }`}
                    >
                      {item.icon(active)}
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              {/* Logout */}
              <div className="px-2 py-3 border-t border-border shrink-0">
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                  Logout
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── Main Content ── */}
        <main
          className="flex-1 min-w-0 overflow-x-hidden pb-safe"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
