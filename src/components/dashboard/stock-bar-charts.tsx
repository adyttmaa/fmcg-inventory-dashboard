"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { InventoryMetric } from "@/types/database";

interface StockBarChartsProps {
  metrics: InventoryMetric[];
}

export function StockBarCharts({ metrics }: StockBarChartsProps) {
  // Chart 1: 8 SKU dengan rasio (stok / reorder_point) paling rendah -> sorot risiko stockout
  const stockVsReorderData = [...metrics]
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

  // Chart 2: Fast-Moving (Top 5) vs Slow-Moving (Bottom 3) berdasarkan total penjualan 30 hari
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
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Stok Saat Ini vs Reorder Point (8 SKU Paling Kritis)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            SKU dengan batang stok lebih pendek dari garis{" "}
            <span className="font-medium text-slate-700">Reorder Point</span>{" "}
            harus diprioritaskan untuk restock.
          </p>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stockVsReorderData}
              margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                vertical={false}
              />
              <XAxis
                dataKey="sku"
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullName ?? ""
                }
                formatter={(value, name) => [
                  `${Number(value).toLocaleString("id-ID")} unit`,
                  name === "stock_qty" ? "Stok Saat Ini" : "Reorder Point",
                ]}
                contentStyle={{
                  borderRadius: "0.75rem",
                  borderColor: "#e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                formatter={(value) =>
                  value === "stock_qty" ? "Stok Saat Ini" : "Reorder Point"
                }
              />
              <Bar dataKey="stock_qty" radius={[4, 4, 0, 0]} maxBarSize={28}>
                {stockVsReorderData.map((entry) => (
                  <Cell
                    key={entry.sku}
                    fill={
                      entry.status === "kritis"
                        ? "#dc2626"
                        : entry.status === "menipis"
                        ? "#f59e0b"
                        : "#10b981"
                    }
                  />
                ))}
              </Bar>
              <Bar
                dataKey="reorder_point"
                fill="#94a3b8"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bar Chart 2: Fast-Moving vs Slow-Moving */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Fast-Moving vs Slow-Moving (Total Terjual 30 Hari)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            <span className="font-medium text-emerald-700">Hijau</span>: Top 5
            terlaris ·{" "}
            <span className="font-medium text-amber-700">Oranye</span>: 3 SKU
            perputaran paling lambat (cek risiko overstock).
          </p>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={velocityData}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="sku"
                width={64}
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullName ?? ""
                }
                formatter={(value) => [
                  `${Number(value).toLocaleString("id-ID")} unit`,
                  "Terjual (30 Hari)",
                ]}
                contentStyle={{
                  borderRadius: "0.75rem",
                  borderColor: "#e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="total_sold_30d"
                radius={[0, 4, 4, 0]}
                maxBarSize={22}
              >
                {velocityData.map((entry) => (
                  <Cell
                    key={entry.sku}
                    fill={
                      entry.tier === "Fast-Moving" ? "#059669" : "#f59e0b"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
