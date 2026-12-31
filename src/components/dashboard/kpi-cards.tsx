import {
  AlertTriangle,
  Boxes,
  Package,
  TrendingUp,
} from "lucide-react";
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

  const cards = [
    {
      title: "Total SKU Aktif",
      value: formatNumberID(totalSku),
      subtitle: `${totalBrands} brand · ${totalCategories} kategori`,
      icon: Package,
      iconBg: "bg-emerald-50 text-emerald-600",
      valueColor: "text-slate-900",
    },
    {
      title: "Total Unit Stok",
      value: `${formatNumberID(totalStockUnits)} unit`,
      subtitle: `Valuasi ${formatCurrencyIDR(totalInventoryValue)}`,
      icon: Boxes,
      iconBg: "bg-sky-50 text-sky-600",
      valueColor: "text-slate-900",
    },
    {
      title: "Produk Kritis (Low Stock)",
      value: `${formatNumberID(criticalCount)} SKU`,
      subtitle: `${formatNumberID(warningCount)} SKU berstatus menipis`,
      icon: AlertTriangle,
      iconBg:
        criticalCount > 0
          ? "bg-red-50 text-red-600"
          : "bg-emerald-50 text-emerald-600",
      valueColor: criticalCount > 0 ? "text-red-600" : "text-emerald-700",
    },
    {
      title: "Penjualan 7 Hari Terakhir",
      value: `${formatNumberID(totalSold7d)} unit`,
      subtitle: `Omzet 30h: ${formatCurrencyIDR(totalRevenue30d)}`,
      icon: TrendingUp,
      iconBg: "bg-amber-50 text-amber-600",
      valueColor: "text-slate-900",
    },
  ];

  return (
    <section
      aria-label="Ringkasan KPI Inventaris"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {card.title}
                </p>
                <p
                  className={`mt-2 text-2xl font-bold tracking-tight ${card.valueColor}`}
                >
                  {card.value}
                </p>
              </div>
              <div className={`rounded-lg p-2.5 ${card.iconBg}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">{card.subtitle}</p>
          </div>
        );
      })}
    </section>
  );
}
