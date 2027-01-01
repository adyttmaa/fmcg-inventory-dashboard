"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/components/theme-provider";
import type { InventoryMetric, StockStatus } from "@/types/database";

interface StockBarChartsProps {
  metrics: InventoryMetric[];
}

interface StockVsReorderItem {
  sku: string;
  fullName: string;
  stock_qty: number;
  reorder_point: number;
  status: StockStatus;
}

const STATUS_COLORS: Record<StockStatus, string> = {
  kritis: "#dc2626",
  menipis: "#f59e0b",
  aman: "#10b981",
};

const REORDER_POINT_COLOR = "#94a3b8";

const STOCK_LEGEND_ITEMS = [
  { label: "Stok Kritis", color: STATUS_COLORS.kritis },
  { label: "Stok Menipis", color: STATUS_COLORS.menipis },
  { label: "Stok Aman", color: STATUS_COLORS.aman },
  { label: "Reorder Point", color: REORDER_POINT_COLOR },
] as const;

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: StockVsReorderItem }>;
}

function StockVsReorderTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0]?.payload;
  if (!item) {
    return null;
  }

  const stockColor = STATUS_COLORS[item.status];

  return (
    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-[var(--text-primary)]">
        {item.fullName}
      </p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: stockColor }}
            />
            Stok Saat Ini
          </span>
          <span
            className="font-semibold tabular-nums"
            style={{ color: stockColor }}
          >
            {item.stock_qty.toLocaleString("id-ID")} unit
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: REORDER_POINT_COLOR }}
            />
            Reorder Point
          </span>
          <span className="font-semibold tabular-nums text-[var(--text-secondary)]">
            {item.reorder_point.toLocaleString("id-ID")} unit
          </span>
        </div>
      </div>
    </div>
  );
}

export function StockBarCharts({ metrics }: StockBarChartsProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const gridColor = isDark ? "#1e2536" : "#e2e8f0";
  const axisColor = isDark ? "#8b9bb4" : "#64748b";
  const axisLineColor = isDark ? "#283248" : "#cbd5e1";
  const cursorFill = isDark ? "rgba(255,255,255,0.04)" : "#f1f5f9";
  const tooltipBg = isDark ? "#171c28" : "#ffffff";
  const tooltipBorder = isDark ? "#2e384e" : "#e2e8f0";
  const tooltipText = isDark ? "#edf2f7" : "#1e293b";

  const stockVsReorderData: StockVsReorderItem[] = [...metrics]
    .sort((a, b) => {
      const ratioA = a.reorder_point > 0 ? a.stock_qty / a.reorder_point : 999;
      const ratioB = b.reorder_point > 0 ? b.stock_qty / b.reorder_point : 999;
      return ratioA - ratioB;
    })
    .slice(0, 8)
    .map((m) => ({
      sku: m.sku.replace("SKU-", ""),
      fullName: m.name,
      stock_qty: m.stock_qty,
      reorder_point: m.reorder_point,
      status: m.stock_status,
    }));

  const sortedByDemand = [...metrics].sort(
    (a, b) => b.total_sold_30d - a.total_sold_30d
  );
  const topFast = sortedByDemand.slice(0, 5);
  const bottomSlow = sortedByDemand.slice(-3);
  const seenIds = new Set<string>();
  const velocityData = [...topFast, ...bottomSlow]
    .filter((item) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    })
    .map((m, idx) => ({
      sku: m.sku.replace("SKU-", ""),
      fullName: m.name,
      total_sold_30d: m.total_sold_30d,
      tier: idx < topFast.length ? "Fast-Moving" : "Slow-Moving",
    }));

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Bar Chart 1: Stok Saat Ini vs Reorder Point */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Stok Saat Ini vs Reorder Point (8 SKU Paling Kritis)
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            SKU dengan batang stok lebih pendek dari batang{" "}
            <span className="font-medium text-[var(--text-primary)]">
              Reorder Point (abu-abu)
            </span>{" "}
            harus diprioritaskan untuk restock.
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stockVsReorderData}
              margin={{ top: 8, right: 12, left: -14, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                vertical={false}
              />
              <XAxis
                dataKey="sku"
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={{ stroke: axisLineColor }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: cursorFill }}
                content={<StockVsReorderTooltip />}
              />
              <Bar dataKey="stock_qty" radius={[4, 4, 0, 0]} maxBarSize={24}>
                {stockVsReorderData.map((entry) => (
                  <Cell key={entry.sku} fill={STATUS_COLORS[entry.status]} />
                ))}
              </Bar>
              <Bar
                dataKey="reorder_point"
                fill={REORDER_POINT_COLOR}
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div
          aria-label="Legenda warna status stok"
          className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)]"
        >
          {STOCK_LEGEND_ITEMS.map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bar Chart 2: Fast-Moving vs Slow-Moving */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Fast-Moving vs Slow-Moving (Total Terjual 30 Hari)
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Perbandingan 5 SKU terlaris (hijau) dengan 3 SKU perputaran paling
            lambat (amber).
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={velocityData}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={{ stroke: axisLineColor }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="sku"
                width={62}
                tick={{ fontSize: 11, fill: axisColor }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: cursorFill }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullName ?? ""
                }
                formatter={(value) => [
                  `${Number(value).toLocaleString("id-ID")} unit`,
                  "Terjual (30 Hari)",
                ]}
                contentStyle={{
                  backgroundColor: tooltipBg,
                  borderColor: tooltipBorder,
                  borderRadius: "0.75rem",
                  fontSize: "12px",
                  color: tooltipText,
                  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
                }}
                labelStyle={{ color: tooltipText, fontWeight: 600 }}
              />
              <Bar
                dataKey="total_sold_30d"
                radius={[0, 4, 4, 0]}
                maxBarSize={20}
              >
                {velocityData.map((entry) => (
                  <Cell
                    key={entry.sku}
                    fill={
                      entry.tier === "Fast-Moving" ? "#10b981" : "#f59e0b"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3.5 flex items-center justify-center gap-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            <span>Fast-Moving (Top 5)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
            <span>Slow-Moving (Bottom 3)</span>
          </div>
        </div>
      </div>
    </section>
  );
}
