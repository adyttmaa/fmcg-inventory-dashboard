import { formatCurrencyIDR, formatNumberID } from "@/lib/analytics";
import type { InventoryMetric } from "@/types/database";

interface KpiCardsProps {
  metrics: InventoryMetric[];
}

export function KpiCards({ metrics }: KpiCardsProps) {
  const totalSku = metrics.length;
  const totalBrands = new Set(metrics.map((m) => m.brand)).size;
  const totalCategories = new Set(metrics.map((m) => m.category)).size;

  const totalStockUnits = metrics.reduce((acc, m) => acc + m.stock_qty, 0);
  const totalInventoryValue = metrics.reduce(
    (acc, m) => acc + m.stock_qty * m.unit_price,
    0
  );

  const criticalCount = metrics.filter((m) => m.stock_status === "kritis").length;
  const warningCount = metrics.filter((m) => m.stock_status === "menipis").length;

  const totalSold7d = metrics.reduce((acc, m) => acc + m.total_sold_7d, 0);
  const totalRevenue30d = metrics.reduce((acc, m) => acc + m.revenue_30d, 0);

  const items = [
    {
      label: "Total SKU Aktif",
      value: formatNumberID(totalSku),
      unit: "SKU",
      meta: `${totalBrands} brand · ${totalCategories} kategori`,
      dotClass: "bg-zinc-400",
      valueClass: "text-zinc-950",
    },
    {
      label: "Total Stok Gudang",
      value: formatNumberID(totalStockUnits),
      unit: "unit",
      meta: `Valuasi ${formatCurrencyIDR(totalInventoryValue)}`,
      dotClass: "bg-emerald-600",
      valueClass: "text-zinc-950",
    },
    {
      label: "Perlu Restock Segera",
      value: formatNumberID(criticalCount),
      unit: "SKU kritis",
      meta: `${formatNumberID(warningCount)} SKU berstatus menipis`,
      dotClass: criticalCount > 0 ? "bg-red-500" : "bg-emerald-500",
      valueClass: criticalCount > 0 ? "text-red-600" : "text-zinc-950",
    },
    {
      label: "Penjualan 7 Hari",
      value: formatNumberID(totalSold7d),
      unit: "unit",
      meta: `Omzet 30 hari: ${formatCurrencyIDR(totalRevenue30d)}`,
      dotClass: "bg-amber-500",
      valueClass: "text-zinc-950",
    },
  ];

  return (
    <section
      id="ringkasan"
      aria-label="Ringkasan KPI Inventaris"
      className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white"
    >
      <div className="grid grid-cols-1 divide-y divide-zinc-200/80 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {items.map((item, idx) => (
          <div
            key={item.label}
            className={`p-5 ${
              idx === 1 || idx === 3 ? "sm:border-l sm:border-zinc-200/80 lg:border-l-0" : ""
            } ${idx >= 2 ? "sm:border-t sm:border-zinc-200/80 lg:border-t-0" : ""}`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`h-1.5 w-1.5 rounded-full ${item.dotClass}`}
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-zinc-500">{item.label}</p>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1.5">
              <span
                className={`text-2xl font-semibold tracking-tight tabular-nums ${item.valueClass}`}
              >
                {item.value}
              </span>
              <span className="text-xs font-medium text-zinc-400">
                {item.unit}
              </span>
            </div>
            <p className="mt-1.5 text-xs tabular-nums text-zinc-500">
              {item.meta}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
