"use client";

import { Modal } from "@/components/ui/modal";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ClipboardCheck,
  Command,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings2,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import type { AuthUser } from "@/lib/rbac";
import { roleLabel } from "@/lib/rbac";
import { useTheme } from "@/components/ui/theme-provider";
import { cn } from "@/lib/utils";
import {
  Badge,
  statusBadgeVariant,
  formatStatusLabel,
} from "@/components/ui/badge";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
  requireNonGeneralLeader?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/training", label: "My Training & Certs", icon: GraduationCap },
  {
    href: "/studio",
    label: "Training Studio",
    icon: Clapperboard,
    roles: ["SYSADMIN", "TIER2_LEADER"],
    requireNonGeneralLeader: true,
  },
  {
    href: "/gradebook",
    label: "Marks & Expiry",
    icon: ClipboardCheck,
    roles: ["SYSADMIN", "AUDITOR", "TIER2_LEADER", "TIER2_MEMBER"],
  },
  { href: "/calendar", label: "Training Schedule", icon: CalendarDays },
  { href: "/notifications", label: "Notifications", icon: Bell },
  {
    href: "/audit",
    label: "Audit & Reports",
    icon: History,
    roles: ["SYSADMIN", "AUDITOR", "TIER2_LEADER"],
  },
  {
    href: "/admin",
    label: "Administration",
    icon: Settings2,
    roles: ["SYSADMIN", "AUDITOR"],
  },
];

interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export function PortalShell({
  user,
  unreadCount,
  children,
}: {
  user: AuthUser;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchStatus, setSearchStatus] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (item.roles && !item.roles.includes(user.role)) return false;
    if (
      item.requireNonGeneralLeader &&
      user.role === "TIER2_LEADER" &&
      user.unit === "GENERAL"
    ) {
      return false;
    }
    return true;
  });

  // Cmd+K / Ctrl+K listener
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  // Debounced global search
  useEffect(() => {
    if (!paletteOpen || query.trim().length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal },
        );
        if (res.ok) {
          const data = await res.json();
          if (!controller.signal.aborted) {
            setResults(data.results || []);
            setSearchStatus("ready");
          }
        } else if (!controller.signal.aborted) {
          setSearchStatus("error");
        }
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setSearchStatus("error");
        }
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, paletteOpen]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const segments = pathname
    .split("/")
    .filter(Boolean)
    .map((s) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));

  return (
    <div className="portal-app flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          "portal-sidebar hidden md:flex flex-col border-r border-border bg-surface transition-[width] duration-200 shrink-0",
          collapsed ? "w-[68px]" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between border-b border-border px-4",
            collapsed ? "flex-col gap-3 py-4" : "h-16",
          )}
        >
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <div className="text-sm font-semibold tracking-tight text-foreground">
                  CPHL Academy
                </div>
                <div className="text-[10px] uppercase tracking-[0.12em] text-foreground-subtle">
                  Training &amp; Certs
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden md:inline-flex h-7 w-7 items-center justify-center rounded border border-border text-foreground-subtle hover:bg-surface-muted hover:text-foreground cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <nav
          className="flex-1 space-y-1 overflow-y-auto p-3"
          aria-label="Portal navigation"
        >
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-foreground-muted hover:bg-surface-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed &&
                  item.href === "/notifications" &&
                  unreadCount > 0 && (
                    <span
                      className={cn(
                        "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-danger text-white",
                      )}
                    >
                      {unreadCount}
                    </span>
                  )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3 space-y-2">
          {!collapsed && (
            <div className="rounded-md bg-surface-muted/70 px-3 py-2">
              <div className="truncate text-xs font-semibold text-foreground">
                {user.fullName}
              </div>
              <div className="truncate text-[11px] text-foreground-subtle">
                {roleLabel(user.role, user.unit)}
              </div>
              <div className="mt-1.5">
                <Badge variant={statusBadgeVariant(user.clearanceStatus)}>
                  {formatStatusLabel(user.clearanceStatus)}
                </Badge>
              </div>
            </div>
          )}
          <div
            className={cn(
              "flex gap-1",
              collapsed ? "flex-col items-stretch" : "items-center",
            )}
          >
            <Link
              href="/"
              aria-label="Public site"
              className="flex-1 rounded-md border border-border px-2.5 py-1.5 text-center text-xs font-medium text-foreground-muted hover:bg-surface-muted hover:text-foreground truncate"
            >
              {collapsed ? "Pub" : "Public Site"}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-foreground-muted hover:border-danger/40 hover:text-danger cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <Modal
          label="Workspace navigation"
          className="cphl-drawer"
          onClose={() => setMobileOpen(false)}
        >
          <div className="relative z-10 flex w-72 flex-col bg-surface border-r border-border">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="text-sm font-semibold">CPHL Academy</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-1.5 text-foreground-muted cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground-muted hover:bg-surface-muted",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-border p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="portal-topbar sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-foreground-muted md:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-foreground-subtle truncate">
              <span>Academy</span>
              {segments.map((seg, i) => (
                <React.Fragment key={i}>
                  <span>/</span>
                  <span
                    className={
                      i === segments.length - 1
                        ? "font-medium text-foreground truncate"
                        : "hidden sm:inline"
                    }
                  >
                    {seg.length > 20 ? `${seg.slice(0, 12)}…` : seg}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search portal"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-background px-3 text-xs text-foreground-subtle hover:border-border-strong hover:text-foreground cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search courses…</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-border bg-surface px-1.5 py-0.5 text-[10px]">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-foreground-muted hover:bg-surface-muted hover:text-foreground cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-foreground-muted hover:bg-surface-muted hover:text-foreground"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        {user.role === "AUDITOR" && (
          <div className="border-b border-warning/30 bg-warning-soft px-4 py-1.5 text-center text-xs font-medium text-warning">
            Auditor workspace · Read-only access to training marks, certificates, and audit records.
          </div>
        )}

        <main
          id="portal-content"
          className="portal-content mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>

      {/* Command Palette & Global Search Modal */}
      {paletteOpen && (
        <Modal label="Search the portal" onClose={() => setPaletteOpen(false)}>
          <div className="w-full max-w-xl overflow-hidden rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 text-foreground-subtle" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setResults([]);
                  setSearchStatus(
                    e.target.value.trim().length >= 2 ? "loading" : "idle",
                  );
                }}
                aria-label="Search courses, programs and certificates"
                placeholder="Search courses, programs, certificates…"
                className="portal-search-field flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-foreground-subtle"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded border border-border px-1.5 py-0.5 text-[10px] text-foreground-subtle cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {query.trim().length < 2 ? (
                <div className="space-y-1">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-subtle">
                    Quick Navigation
                  </div>
                  {visibleNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => {
                          setPaletteOpen(false);
                          router.push(item.href);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-surface-muted cursor-pointer"
                      >
                        <Icon className="h-4 w-4 text-foreground-subtle" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              ) : searchStatus === "loading" ? (
                <p
                  role="status"
                  className="px-4 py-8 text-center text-sm text-foreground-subtle"
                >
                  Searching permitted records…
                </p>
              ) : searchStatus === "error" ? (
                <p
                  role="status"
                  className="px-4 py-8 text-center text-sm text-foreground-subtle"
                >
                  Search is unavailable. Try again or use the sidebar to open a
                  workspace.
                </p>
              ) : results.length > 0 ? (
                <div className="space-y-1">
                  {results.map((r) => (
                    <button
                      key={`${r.type}-${r.id}`}
                      type="button"
                      onClick={() => {
                        setPaletteOpen(false);
                        setQuery("");
                        router.push(r.href);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left hover:bg-surface-muted cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-foreground">
                          {r.title}
                        </div>
                        <div className="truncate text-xs text-foreground-subtle">
                          {r.subtitle}
                        </div>
                      </div>
                      <Badge variant="neutral">{r.type}</Badge>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-8 text-center text-sm text-foreground-subtle">
                  No permitted matches found for &ldquo;{query}&rdquo;.
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
