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
    <section
      id="analitik"
      className="rounded-xl border border-zinc-200/80 bg-white p-6"
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-950">
            Tren Penjualan Harian &amp; Moving Average (7 Hari)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Perbandingan volume penjualan harian dengan rata-rata bergerak 7
            hari untuk memantau arah permintaan.
            {zeroSaleDays > 0 && (
              <span className="ml-1 font-medium text-amber-700">
                ({zeroSaleDays} hari tanpa transaksi)
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter produk untuk grafik tren"
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">Semua Produk (Total)</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} — {product.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100/80 p-0.5">
            {([7, 30] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setDays(period)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  days === period
                    ? "bg-white text-zinc-950 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                {period} Hari
              </button>
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 text-xs text-red-700">
          {error}
        </div>
      ) : (
        <div className="relative h-72 w-full">
          {isLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-white/75 text-xs font-medium text-zinc-500 backdrop-blur-[1px]">
              Memuat tren penjualan...
            </div>
          )}

          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
            >
              <defs>
                <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#047857" stopOpacity={0.14} />
                  <stop offset="95%" stopColor="#047857" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#f4f4f5"
                vertical={false}
              />
              <XAxis
                dataKey="sale_date"
                tickFormatter={formatShortDate}
                tick={{ fontSize: 11, fill: "#71717a" }}
                axisLine={{ stroke: "#e4e4e7" }}
                tickLine={false}
                minTickGap={18}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#71717a" }}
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
                  borderColor: "#e4e4e7",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgba(9, 9, 11, 0.06)",
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                formatter={(value) =>
                  value === "qty_sold"
                    ? "Penjualan Harian (Unit)"
                    : "Moving Average 7 Hari"
                }
              />
              <Area
                type="monotone"
                dataKey="qty_sold"
                stroke="#047857"
                strokeWidth={2}
                fill="url(#salesFill)"
                activeDot={{ r: 4, fill: "#047857" }}
              />
              <Line
                type="monotone"
                dataKey="moving_avg_7d"
                stroke="#d97706"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 4, fill: "#d97706" }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
