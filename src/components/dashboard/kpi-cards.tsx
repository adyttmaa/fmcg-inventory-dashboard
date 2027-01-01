import { formatCurrencyIDR, formatNumberID } from "@/lib/analytics";
import type { AiInsight, InventoryMetric } from "@/types/database";

interface KpiCardsProps {
  metrics: InventoryMetric[];
  insight: AiInsight | null;
}

export function KpiCards({ metrics, insight }: KpiCardsProps) {
  const totalSku = metrics.length;
  const totalBrands = new Set(metrics.map((m) => m.brand)).size;
  const totalCategories = new Set(metrics.map((m) => m.category)).size;

  const totalStockUnits = metrics.reduce((acc, m) => acc + m.stock_qty, 0);
  const totalInventoryValue = metrics.reduce(
    (acc, m) => acc + m.stock_qty * m.unit_price,
    0
  );

  const safeCount = metrics.filter((m) => m.stock_status === "aman").length;
  const warningCount = metrics.filter((m) => m.stock_status === "menipis").length;
  const criticalCount = metrics.filter((m) => m.stock_status === "kritis").length;
  const slowMovingCount = metrics.filter(
    (m) => m.days_of_stock !== null && m.days_of_stock > 60
  ).length;

  const totalSold7d = metrics.reduce((acc, m) => acc + m.total_sold_7d, 0);
  const totalRevenue30d = metrics.reduce((acc, m) => acc + m.revenue_30d, 0);

  // Persentase SKU Aman & Skor Kesiapan Stok (0..100)
  const safePercent =
    totalSku > 0 ? Math.round((safeCount / totalSku) * 100) : 0;
  const readinessScore =
    totalSku > 0
      ? Math.round(((safeCount * 100 + warningCount * 50) / totalSku))
      : 0;

  // Ring progress SVG (radius = 40, circumference = 2 * PI * 40 ≈ 251.3)
  const circumference = 2 * Math.PI * 40;
  const strokeOffset = circumference * (1 - safePercent / 100);

  const breakdownRows = [
    {
      label: "Stok Aman",
      count: safeCount,
      barColor: "bg-emerald-500",
    },
    {
      label: "Stok Menipis",
      count: warningCount,
      barColor: "bg-amber-500",
    },
    {
      label: "Stok Kritis",
      count: criticalCount,
      barColor: "bg-red-500",
    },
    {
      label: "Slow-Moving (>60h)",
      count: slowMovingCount,
      barColor: "bg-sky-500",
    },
  ];

  const metricCards = [
    {
      label: "Total SKU Aktif",
      value: formatNumberID(totalSku),
      meta: `${totalBrands} brand · ${totalCategories} kategori`,
      valueClass: "text-[var(--text-primary)]",
    },
    {
      label: "Total Stok Gudang",
      value: `${formatNumberID(totalStockUnits)}`,
      meta: `Valuasi ${formatCurrencyIDR(totalInventoryValue)}`,
      valueClass: "text-[var(--text-primary)]",
    },
    {
      label: "Perlu Restock Segera",
      value: `${formatNumberID(criticalCount)} SKU`,
      meta: `${formatNumberID(warningCount)} SKU berstatus menipis`,
      valueClass:
        criticalCount > 0
          ? "text-red-600 dark:text-red-400"
          : "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Penjualan 7 Hari",
      value: `${formatNumberID(totalSold7d)} unit`,
      meta: `Omzet 30h: ${formatCurrencyIDR(totalRevenue30d)}`,
      valueClass: "text-[var(--text-primary)]",
    },
  ];

  const healthLabel =
    criticalCount === 0
      ? "Sehat"
      : criticalCount <= 2
      ? "Perlu Pantauan"
      : "Perlu Tindakan";

  const heroDescription =
    insight?.summary_json?.executive_summary ??
    `${safeCount} dari ${totalSku} SKU berada pada level stok aman. Prioritaskan pengadaan untuk ${criticalCount} SKU kritis.`;

  return (
    <section
      id="ringkasan"
      aria-label="Ringkasan Kesehatan Inventaris"
      className="space-y-4"
    >
      {/* Top Hero Row (Adaptasi Referensi: Hero Card Kiri 8-col + Score Breakdown Kanan 4-col) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Hero Health Card — adaptif Light Mode (soft mint-emerald) & Dark Mode (deep emerald-charcoal) */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white p-6 text-slate-900 dark:border-emerald-700/30 dark:from-emerald-950 dark:via-teal-950 dark:to-slate-950 dark:text-slate-100 lg:col-span-8">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/15" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
            {/* Circular Health Ring */}
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg
                className="h-28 w-28 -rotate-90"
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  className="stroke-emerald-200/80 dark:stroke-white/12"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  className="stroke-emerald-600 dark:stroke-emerald-400"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold tabular-nums text-emerald-950 dark:text-white">
                  {safePercent}%
                </span>
                <span className="text-[10px] font-medium text-emerald-700/80 dark:text-emerald-200/80">
                  SKU Aman
                </span>
              </div>
            </div>

            {/* Hero Summary Copy */}
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-200/85">
                  Kesehatan Stok Gudang
                </span>
                <span className="rounded-full bg-emerald-600/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-white/10 dark:text-emerald-200 dark:ring-white/15">
                  {healthLabel}
                </span>
              </div>

              <h2 className="text-lg font-semibold leading-snug tracking-tight text-slate-900 dark:text-white sm:text-xl">
                {safeCount} dari {totalSku} SKU dalam kondisi stok aman
              </h2>

              <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                {heroDescription}
              </p>
            </div>
          </div>
        </div>

        {/* Readiness Score & Status Breakdown Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Skor Kesiapan Stok
              </p>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-3xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                  {readinessScore}
                </span>
                <span className="text-sm font-medium text-[var(--text-muted)]">
                  /100
                </span>
              </div>
            </div>
            <a
              href="#inventaris"
              className="text-xs font-medium text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400"
            >
              Detail →
            </a>
          </div>

          <div className="mt-5 space-y-3">
            {breakdownRows.map((row) => {
              const widthPct =
                totalSku > 0 ? Math.round((row.count / totalSku) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {row.label}
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {row.count} / {totalSku}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className={`h-full rounded-full ${row.barColor}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4 Spacious Metric Cards (Adaptasi Referensi) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition hover:border-[var(--border-strong)]"
          >
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {card.label}
            </p>
            <p
              className={`mt-2.5 text-2xl font-semibold tracking-tight tabular-nums ${card.valueClass}`}
            >
              {card.value}
            </p>
            <p className="mt-1.5 text-xs tabular-nums text-[var(--text-secondary)]">
              {card.meta}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
