import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/auth";
import {
  getDailySalesTrend,
  getInventoryMetrics,
  getLatestAiInsight,
} from "@/lib/analytics";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { AiInsightPanel } from "@/components/dashboard/ai-insight-panel";
import { SalesTrendChart } from "@/components/dashboard/sales-trend-chart";
import { StockBarCharts } from "@/components/dashboard/stock-bar-charts";
import { InventoryTable } from "@/components/dashboard/inventory-table";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] lg:pl-64">
      <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="space-y-2">
          <div className="h-6 w-56 animate-pulse rounded bg-[var(--bg-elevated)]" />
          <div className="h-4 w-72 animate-pulse rounded bg-[var(--bg-elevated)]" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-8" />
          <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:col-span-4" />
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </main>
    </div>
  );
}

async function DashboardContent() {
  await connection();

  const currentUser = await getCurrentUserProfile();

  if (!currentUser) {
    redirect("/login");
  }

  const [metricsResult, trendResult, insightResult] = await Promise.all([
    getInventoryMetrics(),
    getDailySalesTrend(30, null),
    getLatestAiInsight(),
  ]);

  const isAdmin = currentUser.role === "admin";
  const hasError = Boolean(metricsResult.error || trendResult.error);
  const criticalCount = metricsResult.data.filter(
    (m) => m.stock_status === "kritis"
  ).length;

  const todayFormatted = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <DashboardShell
      userName={currentUser.fullName}
      userEmail={currentUser.email}
      userRole={currentUser.role}
      criticalCount={criticalCount}
    >
      {/* Page Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Ringkasan Inventaris &amp; Permintaan
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Pantau ketahanan stok gudang, arah permintaan, dan prioritas restock
            produk FMCG.
          </p>
        </div>
        <p className="text-xs text-[var(--text-muted)]">{todayFormatted}</p>
      </div>

      {hasError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-600 dark:text-red-400"
        >
          <p className="font-semibold">
            Data analitik sedang tidak dapat dimuat.
          </p>
          <p className="mt-1 text-xs">
            Silakan muat ulang halaman atau coba kembali beberapa saat lagi.
          </p>
        </div>
      ) : (
        <>
          <KpiCards
            metrics={metricsResult.data}
            insight={insightResult.data}
          />

          <AiInsightPanel insight={insightResult.data} isAdmin={isAdmin} />

          <SalesTrendChart
            initialData={trendResult.data}
            products={metricsResult.data.map((m) => ({
              id: m.id,
              sku: m.sku,
              name: m.name,
            }))}
          />

          <StockBarCharts metrics={metricsResult.data} />

          <InventoryTable metrics={metricsResult.data} isAdmin={isAdmin} />
        </>
      )}
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
