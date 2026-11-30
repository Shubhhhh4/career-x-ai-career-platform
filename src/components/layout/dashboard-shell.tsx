"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Compass,
  BarChart3,
  Route,
  Briefcase,
  Kanban,
  FileText,
  Sparkles,
  Mic,
  FolderGit2,
  Bookmark,
  Bell,
  User,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Search,
  Download,
} from "lucide-react";
import { CareerXLogo } from "@/components/ui/primitives";
import { ThemeToggleButton, useTheme } from "@/components/providers/app-providers";

interface ShellUser {
  id: number;
  name: string;
  email: string;
  targetRole?: string;
  avatarUrl?: string;
  preferredTheme?: string;
}

const WORKSPACE_LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/career-explorer", label: "Career Explorer", icon: Compass },
  { href: "/dashboard/skills", label: "Skill Analysis", icon: BarChart3 },
  { href: "/dashboard/roadmap", label: "My Roadmap", icon: Route },
  { href: "/dashboard/jobs", label: "Find Jobs", icon: Briefcase },
  { href: "/dashboard/applications", label: "Applications", icon: Kanban },
  { href: "/dashboard/resume", label: "Resume Studio", icon: FileText },
  { href: "/dashboard/mentor", label: "AI Mentor", icon: Sparkles },
  { href: "/dashboard/interview-prep", label: "Interview Prep", icon: Mic },
  { href: "/dashboard/projects", label: "Projects", icon: FolderGit2 },
];

const PERSONAL_LINKS = [
  { href: "/dashboard/saved", label: "Saved", icon: Bookmark },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({
  user,
  initialUnread,
  children,
}: {
  user: ShellUser;
  initialUnread: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnread);
  const [quickSearch, setQuickSearch] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const closeOverlays = () => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
  };

  useEffect(() => {
    // Sync user DB theme preference on initial mount if stored
    if (
      user.preferredTheme === "dark" ||
      user.preferredTheme === "light" ||
      user.preferredTheme === "system"
    ) {
      if (!localStorage.getItem("careerx-theme")) {
        setTheme(user.preferredTheme);
      }
    }
  }, [user.preferredTheme, setTheme]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.unreadCount === "number") setUnreadCount(d.unreadCount);
      })
      .catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function handleQuickSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    router.push(`/dashboard/jobs?q=${encodeURIComponent(q)}`);
  }

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/dashboard/career-explorer" && pathname.startsWith("/dashboard/careers/")) {
      return true;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6 overflow-y-auto px-3 py-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2">
          {(!collapsed || isMobile) && <CareerXLogo href="/dashboard" size="sm" />}
          {!isMobile ? (
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Workspace Navigation */}
        <div>
          {(!collapsed || isMobile) && (
            <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Workspace
            </p>
          )}
          <nav className="space-y-0.5">
            {WORKSPACE_LINKS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeOverlays}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Personal Navigation */}
        <div>
          {(!collapsed || isMobile) && (
            <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Personal
            </p>
          )}
          <nav className="space-y-0.5">
            {PERSONAL_LINKS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              const showBadge = item.href === "/dashboard/notifications" && unreadCount > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </span>
                  {showBadge && (!collapsed || isMobile) && (
                    <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Profile Mini-Card + Theme + Logout */}
      <div className="border-t border-zinc-200 dark:border-zinc-800 p-3 space-y-2.5">
        {(!collapsed || isMobile) && (
          <Link
            href="/dashboard/profile"
            className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white overflow-hidden">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {user.targetRole || "Explorer"}
              </p>
            </div>
          </Link>
        )}

        <div className={`flex items-center ${collapsed && !isMobile ? "flex-col gap-2" : "justify-between gap-2"}`}>
          <ThemeToggleButton compact={collapsed && !isMobile} />
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-500/30 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            {(!collapsed || isMobile) && <span>Logout</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#09090B]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-zinc-200/80 dark:border-zinc-800/90 bg-white dark:bg-[#111113] transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-[#111113] border-r border-zinc-200 dark:border-zinc-800 h-full">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#09090B]/85 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleQuickSearchSubmit} className="relative w-full">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search roles, skills, or jobs (Enter)..."
                className="w-full rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/70 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-indigo-500"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-block text-xs text-zinc-400">
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>

            <a
              href="/api/download-source"
              download="career-x-ai-career-platform.zip"
              title="Download GitHub-ready project ZIP"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">Download ZIP</span>
            </a>

            <Link
              href="/dashboard/notifications"
              className="relative rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                  {initials}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">{user.name}</span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-1.5 shadow-xl z-50">
                  <div className="px-2.5 py-2 border-b border-zinc-100 dark:border-zinc-800">
                    <p className="text-xs font-semibold truncate">{user.name}</p>
                    <p className="text-[11px] text-zinc-500 truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/dashboard/profile"
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 mt-1"
                  >
                    <User className="w-3.5 h-3.5" /> Profile
                  </Link>
                  <Link
                    href="/dashboard/settings"
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <Settings className="w-3.5 h-3.5" /> Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
