"use client";

import { useState } from "react";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { useTheme } from "@/components/theme-provider";
import type { UserRole } from "@/types/database";

interface DashboardShellProps {
  userName: string;
  userEmail: string;
  userRole: UserRole;
  criticalCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "#ringkasan", label: "Ringkasan", icon: LayoutDashboard },
  { href: "#analisis-ai", label: "Analisis AI", icon: Sparkles },
  { href: "#analitik", label: "Tren & Stok", icon: BarChart3 },
  { href: "#inventaris", label: "Inventaris SKU", icon: Package },
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function DashboardShell({
  userName,
  userEmail,
  userRole,
  criticalCount,
  children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const isAdmin = userRole === "admin";
  const initials = getInitials(userName);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--bg-surface)]">
      {/* Brand + Nav */}
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600/15 ring-1 ring-emerald-500/30">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M4 17L9 12L13 15L20 7"
                  stroke="#10b981"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15 7H20V12"
                  stroke="#10b981"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                NutriStock
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Inventory &amp; Demand
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup navigasi"
            className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Navigasi utama" className="p-3.5">
          <p className="mb-2.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Operasional
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const showAlertCount =
                item.href === "#inventaris" && criticalCount > 0;

              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className="h-4 w-4 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    {showAlertCount && (
                      <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-red-600 dark:text-red-400">
                        {criticalCount}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Theme Toggle + User Footer */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] p-4">
        {/* Light / Dark Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Ubah tema tampilan"
          className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <span className="flex items-center gap-2">
            {theme === "dark" ? (
              <Moon className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-500" />
            )}
            <span>{theme === "dark" ? "Mode Gelap" : "Mode Terang"}</span>
          </span>
          <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] ring-1 ring-[var(--border-subtle)]">
            Ganti
          </span>
        </button>

        {/* User Info */}
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] ring-1 ring-[var(--border-subtle)]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {userName}
              </p>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                  isAdmin
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : "bg-[var(--bg-elevated)] text-[var(--text-muted)] ring-1 ring-[var(--border-subtle)]"
                }`}
              >
                {isAdmin ? "Admin" : "Viewer"}
              </span>
            </div>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              {userEmail}
            </p>
          </div>
        </div>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[var(--border-subtle)] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-xs lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="cursor-pointer rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            NutriStock
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Ubah tema"
            className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)]"
          >
            {theme === "dark" ? (
              <Moon className="h-4 w-4 text-emerald-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
          </button>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isAdmin
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
            }`}
          >
            {isAdmin ? "Admin" : "Viewer"}
          </span>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="h-full w-64 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
