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
    <div className="min-h-screen bg-zinc-50 lg:pl-60">
      <div className="fixed inset-y-0 left-0 hidden w-60 border-r border-zinc-200/80 bg-white lg:block" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="space-y-2">
          <div className="h-6 w-52 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-72 animate-pulse rounded bg-zinc-100" />
        </div>
        <div className="h-28 animate-pulse rounded-xl border border-zinc-200/80 bg-white" />
        <div className="h-72 animate-pulse rounded-xl border border-zinc-200/80 bg-white" />
        <div className="h-80 animate-pulse rounded-xl border border-zinc-200/80 bg-white" />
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
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            Ringkasan Inventaris &amp; Permintaan
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Pantau ketahanan stok gudang, arah permintaan, dan prioritas restock
            produk FMCG.
          </p>
        </div>
        <p className="text-xs text-zinc-400">{todayFormatted}</p>
      </div>

      {hasError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50/70 p-5 text-sm text-red-700"
        >
          <p className="font-semibold">
            Data analitik sedang tidak dapat dimuat.
          </p>
          <p className="mt-1 text-xs text-red-600">
            Silakan muat ulang halaman atau coba kembali beberapa saat lagi.
          </p>
        </div>
      ) : (
        <>
          <KpiCards metrics={metricsResult.data} />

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
