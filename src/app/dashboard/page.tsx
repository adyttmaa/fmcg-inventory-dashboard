import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/auth";
import {
  getDailySalesTrend,
  getInventoryMetrics,
  getLatestAiInsight,
} from "@/lib/analytics";
import { logoutAction } from "@/app/login/actions";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { AiInsightPanel } from "@/components/dashboard/ai-insight-panel";
import { SalesTrendChart } from "@/components/dashboard/sales-trend-chart";
import { StockBarCharts } from "@/components/dashboard/stock-bar-charts";
import { InventoryTable } from "@/components/dashboard/inventory-table";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-200" />
            <div className="space-y-1.5">
              <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
          <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </main>
    </div>
  );
}

async function DashboardContent() {
  // Menandai subtree ini agar dirender dinamis saat request (Next.js 16 PPR)
  await connection();

  const currentUser = await getCurrentUserProfile();

  if (!currentUser) {
    redirect("/login");
  }

  // Jalankan semua query analitik & cache AI Insight secara paralel (menghindari waterfall)
  const [metricsResult, trendResult, insightResult] = await Promise.all([
    getInventoryMetrics(),
    getDailySalesTrend(30, null),
    getLatestAiInsight(),
  ]);

  const isAdmin = currentUser.role === "admin";
  const hasError = metricsResult.error || trendResult.error;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white shadow-xs">
              FI
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                FMCG Inventory &amp; Demand
              </h1>
              <p className="text-xs text-slate-500">
                Operational Analytics &amp; Restock Forecasting
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-center justify-end gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {currentUser.fullName}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isAdmin
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {isAdmin ? "Admin" : "Viewer"}
                </span>
              </div>
              <p className="text-xs text-slate-500">{currentUser.email}</p>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-7">
        {/* Ringkasan Role */}
        <div
          className={`flex flex-col justify-between gap-2 rounded-xl border px-5 py-3.5 text-xs sm:flex-row sm:items-center ${
            isAdmin
              ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
              : "border-sky-200 bg-sky-50/80 text-sky-900"
          }`}
        >
          <p>
            <span className="font-semibold">
              {isAdmin ? "Mode Admin Operasional:" : "Mode Viewer (Read-Only):"}
            </span>{" "}
            {isAdmin
              ? "Kamu memiliki izin penuh untuk mengelola produk & stok, Import CSV penjualan, dan men-generate AI Operational Insight."
              : "Kamu memiliki akses baca penuh ke KPI, AI Insight tersimpan, grafik tren Moving Average, dan estimasi Days of Stock."}
          </p>
          <span className="shrink-0 font-mono text-[11px] opacity-75">
            PostgreSQL RPC + Recharts
          </span>
        </div>

        {hasError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <p className="font-semibold">
              Gagal memuat data analitik dari PostgreSQL:
            </p>
            <p className="mt-1 font-mono text-xs">
              {metricsResult.error || trendResult.error}
            </p>
            <p className="mt-2 text-xs text-red-600">
              Pastikan file{" "}
              <code className="rounded bg-red-100 px-1 py-0.5 font-mono">
                supabase/002_analytics_functions.sql
              </code>{" "}
              sudah dijalankan di Supabase SQL Editor.
            </p>
          </div>
        ) : (
          <>
            {/* 1. 4 Kartu KPI */}
            <KpiCards metrics={metricsResult.data} />

            {/* 2. Panel AI Operational Insight (Cache JSONB + Gemini API) */}
            <AiInsightPanel insight={insightResult.data} isAdmin={isAdmin} />

            {/* 3. Line Chart Tren Penjualan + Moving Average 7 Hari */}
            <SalesTrendChart
              initialData={trendResult.data}
              products={metricsResult.data.map((m) => ({
                id: m.id,
                sku: m.sku,
                name: m.name,
              }))}
            />

            {/* 3. Bar Charts: Stok vs ROP & Fast/Slow-Moving */}
            <StockBarCharts metrics={metricsResult.data} />

            {/* 4. Tabel Status Stok & Days of Stock Interaktif (+ CRUD Admin) */}
            <InventoryTable metrics={metricsResult.data} isAdmin={isAdmin} />
          </>
        )}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
