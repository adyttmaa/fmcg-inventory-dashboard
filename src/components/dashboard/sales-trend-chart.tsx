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
  const [days, setDays] = useState<7 | 30>(30);
  const [selectedProductId, setSelectedProductId] = useState<string>("all");
  const [filteredData, setFilteredData] =
    useState<DailySalesTrendPoint[]>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDefaultView = days === 30 && selectedProductId === "all";
  // Saat tampilan default (30 hari & Semua SKU), langsung gunakan `initialData`
  // dari Server Component agar otomatis ter-update saat revalidatePath() tanpa
  // memanggil setState sinkron di dalam useEffect.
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

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Tren Penjualan Harian &amp; Prediksi Moving Average (7 Hari)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Dihitung di PostgreSQL memakai{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
              generate_series()
            </code>{" "}
            + Window Function.{" "}
            {zeroSaleDays > 0 && (
              <span className="font-medium text-amber-700">
                ({zeroSaleDays} hari tanpa transaksi otomatis diisi 0)
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filter SKU */}
          <select
            aria-label="Filter produk untuk grafik tren"
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            <option value="all">Semua Produk (Total)</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} — {product.name}
              </option>
            ))}
          </select>

          {/* Toggle 7 / 30 Hari */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            {([7, 30] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setDays(period)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition ${
                  days === period
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {period} Hari
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <div className="relative h-80 w-full">
          {isLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/70 text-xs font-medium text-slate-600 backdrop-blur-[1px]">
              Memuat data dari PostgreSQL...
            </div>
          )}

          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
            >
              <defs>
                <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                vertical={false}
              />
              <XAxis
                dataKey="sale_date"
                tickFormatter={formatShortDate}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
                minTickGap={18}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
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
                  borderRadius: "0.75rem",
                  borderColor: "#e2e8f0",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                formatter={(value) =>
                  value === "qty_sold"
                    ? "Penjualan Harian (Unit)"
                    : "Moving Average 7 Hari (Prediksi)"
                }
              />
              <Area
                type="monotone"
                dataKey="qty_sold"
                stroke="#059669"
                strokeWidth={2}
                fill="url(#salesFill)"
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="moving_avg_7d"
                stroke="#d97706"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={false}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
