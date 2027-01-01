"use client";

import { useEffect, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/components/theme-provider";
import type {
  DailySalesTrendPoint,
  InventoryMetric,
} from "@/types/database";

interface SalesTrendChartProps {
  initialData: DailySalesTrendPoint[];
  products: Pick<InventoryMetric, "id" | "sku" | "name">[];
}

function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatFullDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function SalesTrendChart({
  initialData,
  products,
}: SalesTrendChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [days, setDays] = useState<7 | 30>(30);
  const [selectedProductId, setSelectedProductId] = useState<string>("all");
  const [filteredData, setFilteredData] =
    useState<DailySalesTrendPoint[]>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDefaultView = days === 30 && selectedProductId === "all";
  const data = isDefaultView ? initialData : filteredData;

  useEffect(() => {
    if (isDefaultView) {
      return;
    }

    const controller = new AbortController();

    async function fetchTrend() {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          days: String(days),
          productId: selectedProductId,
        });
        const res = await fetch(`/api/analytics/sales-trend?${params}`, {
          signal: controller.signal,
        });

        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || "Gagal memuat tren penjualan.");
        }

        const payload = (await res.json()) as { data: DailySalesTrendPoint[] };
        setFilteredData(payload.data ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError((err as Error).message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchTrend();
    return () => controller.abort();
  }, [days, selectedProductId, isDefaultView, initialData]);

  const zeroSaleDays = data.filter((point) => point.qty_sold === 0).length;

  const gridColor = isDark ? "#1e2536" : "#e2e8f0";
  const axisColor = isDark ? "#8b9bb4" : "#64748b";
  const axisLineColor = isDark ? "#283248" : "#cbd5e1";
  const tooltipBg = isDark ? "#171c28" : "#ffffff";
  const tooltipBorder = isDark ? "#2e384e" : "#e2e8f0";
  const tooltipText = isDark ? "#edf2f7" : "#1e293b";

  return (
    <section
      id="analitik"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Tren Penjualan Harian &amp; Moving Average (7 Hari)
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Perbandingan volume penjualan harian dengan rata-rata bergerak 7
            hari untuk memantau arah permintaan.
            {zeroSaleDays > 0 && (
              <span className="ml-1 font-medium text-amber-600 dark:text-amber-400">
                ({zeroSaleDays} hari tanpa transaksi)
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter produk untuk grafik tren"
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">Semua Produk (Total)</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} — {product.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
            {([7, 30] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setDays(period)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition ${
                  days === period
                    ? "bg-emerald-600 text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {period} Hari
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      ) : (
        <div className="relative h-76 w-full">
          {isLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-[var(--bg-surface)]/75 text-xs font-medium text-[var(--text-secondary)] backdrop-blur-[1px]">
              Memuat tren penjualan...
            </div>
          )}

          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 10, right: 12, left: -14, bottom: 4 }}
            >
              <defs>
                <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="#10b981"
                    stopOpacity={isDark ? 0.25 : 0.18}
                  />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                vertical={false}
              />
              <XAxis
                dataKey="sale_date"
                tickFormatter={formatShortDate}
                tick={{ fontSize: 12, fill: axisColor }}
                axisLine={{ stroke: axisLineColor }}
                tickLine={false}
                minTickGap={20}
              />
              <YAxis
                tick={{ fontSize: 12, fill: axisColor }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                labelFormatter={(label) => formatFullDate(String(label))}
                formatter={(value, name) => [
                  `${Number(value).toLocaleString("id-ID")} unit`,
                  name === "qty_sold"
                    ? "Penjualan Harian"
                    : "Moving Average (7 Hari)",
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
              <Legend
                wrapperStyle={{
                  fontSize: "12px",
                  paddingTop: "10px",
                  color: axisColor,
                }}
                formatter={(value) =>
                  value === "qty_sold"
                    ? "Penjualan Harian (Unit)"
                    : "Moving Average 7 Hari"
                }
              />
              <Area
                type="monotone"
                dataKey="qty_sold"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#salesFill)"
                activeDot={{ r: 4, fill: "#10b981" }}
              />
              <Line
                type="monotone"
                dataKey="moving_avg_7d"
                stroke="#f59e0b"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 4, fill: "#f59e0b" }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
