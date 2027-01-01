"use client";

import { useCallback, useMemo, useState } from "react";
import {
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { InventoryMetric, StockStatus } from "@/types/database";
import {
  DeleteProductModal,
  ProductModal,
} from "@/components/dashboard/product-modal";
import { ImportCsvModal } from "@/components/dashboard/import-csv-modal";

interface InventoryTableProps {
  metrics: InventoryMetric[];
  isAdmin: boolean;
}

type StatusFilter = "all" | StockStatus;

const STATUS_BADGE: Record<StockStatus, { label: string; cls: string }> = {
  kritis: { label: "Kritis", cls: "bg-red-100 text-red-700" },
  menipis: { label: "Menipis", cls: "bg-amber-100 text-amber-800" },
  aman: { label: "Aman", cls: "bg-emerald-100 text-emerald-700" },
};

export function InventoryTable({ metrics, isAdmin }: InventoryTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // State modal CRUD & Import CSV (hanya digunakan jika isAdmin === true)
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportCsvOpen, setIsImportCsvOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<InventoryMetric | null>(
    null
  );
  const [deletingProduct, setDeletingProduct] =
    useState<InventoryMetric | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(metrics.map((m) => m.category))).sort(),
    [metrics]
  );

  const brands = useMemo(
    () => Array.from(new Set(metrics.map((m) => m.brand))).sort(),
    [metrics]
  );

  const counts = useMemo(
    () => ({
      all: metrics.length,
      kritis: metrics.filter((m) => m.stock_status === "kritis").length,
      menipis: metrics.filter((m) => m.stock_status === "menipis").length,
      aman: metrics.filter((m) => m.stock_status === "aman").length,
    }),
    [metrics]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return metrics.filter((item) => {
      if (statusFilter !== "all" && item.stock_status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (
        query &&
        !item.sku.toLowerCase().includes(query) &&
        !item.name.toLowerCase().includes(query) &&
        !item.brand.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [metrics, search, statusFilter, categoryFilter]);

  const handleActionSuccess = useCallback((message: string) => {
    setIsCreateOpen(false);
    setIsImportCsvOpen(false);
    setEditingProduct(null);
    setDeletingProduct(null);
    setFeedbackMessage(message);
  }, []);

  const totalColumns = isAdmin ? 8 : 7;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Status Stok &amp; Estimasi Habis (Days of Stock)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Diurutkan berdasarkan prioritas restock.{" "}
            <span className="font-medium text-slate-700">Days of Stock</span> =
            stok saat ini ÷ rata-rata penjualan harian 7 hari.
          </p>
        </div>

        {/* Search, Category Filter, & Tombol Tambah Produk (Admin Only) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari SKU, produk, brand..."
              className="w-56 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <select
            aria-label="Filter kategori produk"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setFeedbackMessage(null);
                  setIsImportCsvOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedbackMessage(null);
                  setIsCreateOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Produk
              </button>
            </>
          )}
        </div>
      </div>

      {/* Feedback Banner setelah CRUD sukses */}
      {feedbackMessage && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {feedbackMessage}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            aria-label="Tutup notifikasi"
            className="cursor-pointer rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Status Filter Pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {(
          [
            { key: "all", label: "Semua" },
            { key: "kritis", label: "Kritis" },
            { key: "menipis", label: "Menipis" },
            { key: "aman", label: "Aman" },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                active
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label} ({counts[tab.key]})
            </button>
          );
        })}
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Produk &amp; Brand</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3 text-right">Stok / ROP</th>
              <th className="px-4 py-3 text-right">Avg Jual (7h / 30h)</th>
              <th className="px-4 py-3 text-right">Days of Stock</th>
              <th className="px-4 py-3 text-center">Status</th>
              {isAdmin && <th className="px-4 py-3 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={totalColumns}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  Tidak ada SKU yang cocok dengan filter pencarian.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const badge = STATUS_BADGE[item.stock_status];
                const stockRatio =
                  item.reorder_point > 0
                    ? Math.min(100, (item.stock_qty / item.reorder_point) * 100)
                    : 100;

                const daysColor =
                  item.days_of_stock === null
                    ? "text-slate-400"
                    : item.days_of_stock <= 4
                    ? "font-bold text-red-600"
                    : item.days_of_stock <= 10
                    ? "font-semibold text-amber-700"
                    : "font-medium text-emerald-700";

                return (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {item.sku}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.brand}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {item.category}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-semibold text-slate-900">
                        {item.stock_qty.toLocaleString("id-ID")}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          / {item.reorder_point.toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div className="ml-auto mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            item.stock_status === "kritis"
                              ? "bg-red-500"
                              : item.stock_status === "menipis"
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${stockRatio}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">
                        {item.avg_daily_sales_7d.toFixed(1)}
                      </span>{" "}
                      / {item.avg_daily_sales_30d.toFixed(1)}
                      <span className="block text-[11px] text-slate-400">
                        unit/hari
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-right text-sm ${daysColor}`}>
                      {item.days_of_stock === null ? (
                        "—"
                      ) : (
                        <>
                          {item.days_of_stock.toFixed(1)} hari
                          {item.days_of_stock > 60 && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Slow
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackMessage(null);
                              setEditingProduct(item);
                            }}
                            title={`Edit ${item.sku}`}
                            aria-label={`Edit ${item.sku}`}
                            className="cursor-pointer rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-emerald-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackMessage(null);
                              setDeletingProduct(item);
                            }}
                            title={`Hapus ${item.sku}`}
                            aria-label={`Hapus ${item.sku}`}
                            className="cursor-pointer rounded-md p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modals CRUD (hanya dirender untuk Admin) */}
      {isAdmin && isCreateOpen && (
        <ProductModal
          key="create-product"
          mode="create"
          existingCategories={categories}
          existingBrands={brands}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={handleActionSuccess}
        />
      )}

      {isAdmin && editingProduct && (
        <ProductModal
          key={`edit-${editingProduct.id}`}
          mode="edit"
          product={editingProduct}
          existingCategories={categories}
          existingBrands={brands}
          onClose={() => setEditingProduct(null)}
          onSuccess={handleActionSuccess}
        />
      )}

      {isAdmin && isImportCsvOpen && (
        <ImportCsvModal
          key="import-csv"
          existingSkus={metrics.map((m) => m.sku)}
          onClose={() => setIsImportCsvOpen(false)}
          onSuccess={handleActionSuccess}
        />
      )}

      {isAdmin && deletingProduct && (
        <DeleteProductModal
          product={deletingProduct}
          onClose={() => setDeletingProduct(null)}
          onDeleted={handleActionSuccess}
        />
      )}
    </section>
  );
}
