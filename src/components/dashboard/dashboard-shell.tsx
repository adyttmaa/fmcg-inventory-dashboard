"use client";

import { useState } from "react";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Sparkles,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/login/actions";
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
  const isAdmin = userRole === "admin";
  const initials = getInitials(userName);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      {/* Brand + Nav */}
      <div>
        <div className="flex h-16 items-center justify-between border-b border-zinc-200/80 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M4 17L9 12L13 15L20 7"
                  stroke="#34d399"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15 7H20V12"
                  stroke="#34d399"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-zinc-950">
                NutriStock
              </p>
              <p className="text-[11px] text-zinc-500">Inventory &amp; Demand</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup navigasi"
            className="cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Navigasi utama" className="p-3">
          <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Operasional
          </p>
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const showAlertCount =
                item.href === "#inventaris" && criticalCount > 0;

              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-600 transition hover:bg-zinc-100/80 hover:text-zinc-950"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className="h-4 w-4 text-zinc-400"
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    {showAlertCount && (
                      <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-red-700 ring-1 ring-inset ring-red-200/80">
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

      {/* User & Logout Footer */}
      <div className="border-t border-zinc-200/80 p-3.5">
        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-700 ring-1 ring-zinc-200">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-xs font-semibold text-zinc-900">
                {userName}
              </p>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  isAdmin
                    ? "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200/80"
                    : "bg-zinc-100 text-zinc-600 ring-1 ring-inset ring-zinc-200"
                }`}
              >
                {isAdmin ? "Admin" : "Viewer"}
              </span>
            </div>
            <p className="truncate text-[11px] text-zinc-500">{userEmail}</p>
          </div>
        </div>

        <form action={logoutAction} className="mt-2.5">
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-950"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Keluar
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-zinc-200/80 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200/80 bg-white/95 px-4 backdrop-blur-xs lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="cursor-pointer rounded-md p-1.5 text-zinc-600 hover:bg-zinc-100"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold tracking-tight text-zinc-950">
            NutriStock
          </span>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            isAdmin
              ? "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200"
              : "bg-zinc-100 text-zinc-600 ring-1 ring-inset ring-zinc-200"
          }`}
        >
          {isAdmin ? "Admin" : "Viewer"}
        </span>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-zinc-950/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="h-full w-64 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-60">
        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
