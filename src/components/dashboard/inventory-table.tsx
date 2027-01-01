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

const STATUS_BADGE: Record<
  StockStatus,
  { label: string; dot: string; cls: string }
> = {
  kritis: {
    label: "Kritis",
    dot: "bg-red-500",
    cls: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/80",
  },
  menipis: {
    label: "Menipis",
    dot: "bg-amber-500",
    cls: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
  },
  aman: {
    label: "Aman",
    dot: "bg-emerald-500",
    cls: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
  },
};

export function InventoryTable({ metrics, isAdmin }: InventoryTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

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
    <section
      id="inventaris"
      className="rounded-xl border border-zinc-200/80 bg-white"
    >
      {/* Baris 1: Judul + Tombol Aksi Admin sejajar rapi (tidak patah ke baris bawah) */}
      <div className="flex flex-col gap-3 border-b border-zinc-200/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-950">
            Inventaris SKU &amp; Estimasi Ketahanan Stok
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Diurutkan berdasarkan prioritas restock. Days of Stock dihitung dari
            stok saat ini dibagi rata-rata penjualan harian 7 hari terakhir.
          </p>
        </div>

        {isAdmin && (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFeedbackMessage(null);
                setIsImportCsvOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-950"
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah Produk
            </button>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedbackMessage && (
        <div
          role="status"
          className="flex items-center justify-between border-b border-zinc-200/80 bg-emerald-50/50 px-6 py-2.5 text-xs font-medium text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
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

      {/* Baris 2: Filter Status (kiri) + Search & Kategori (kanan) */}
      <div className="flex flex-col gap-3 border-b border-zinc-200/80 px-6 py-3.5 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100/80 p-1">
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
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition ${
                  active
                    ? "bg-white text-zinc-950 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                {tab.label}{" "}
                <span className={active ? "text-zinc-500" : "text-zinc-400"}>
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari SKU, produk, brand..."
              className="w-56 rounded-lg border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter kategori produk"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200/80 bg-zinc-50/80 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-6 py-3">SKU</th>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3 text-right">Stok / ROP</th>
              <th className="px-4 py-3 text-right">Avg Jual (7h / 30h)</th>
              <th className="px-4 py-3 text-right">Days of Stock</th>
              <th className="px-4 py-3 text-center">Status</th>
              {isAdmin && <th className="px-6 py-3 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={totalColumns}
                  className="px-6 py-10 text-center text-xs text-zinc-500"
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
                    ? "text-zinc-400"
                    : item.days_of_stock <= 4
                    ? "font-semibold text-red-600"
                    : item.days_of_stock <= 10
                    ? "font-medium text-amber-700"
                    : "text-zinc-700";

                return (
                  <tr key={item.id} className="transition hover:bg-zinc-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs text-zinc-500">
                      {item.sku}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-[13px] font-medium text-zinc-950">
                        {item.name}
                      </p>
                      <p className="text-xs text-zinc-400">{item.brand}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-600">
                      {item.category}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      <div className="text-[13px] font-medium text-zinc-950">
                        {item.stock_qty.toLocaleString("id-ID")}{" "}
                        <span className="text-xs font-normal text-zinc-400">
                          / {item.reorder_point.toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div className="ml-auto mt-1 h-1 w-20 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className={`h-full rounded-full ${
                            item.stock_status === "kritis"
                              ? "bg-red-500"
                              : item.stock_status === "menipis"
                              ? "bg-amber-500"
                              : "bg-emerald-600"
                          }`}
                          style={{ width: `${stockRatio}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs tabular-nums text-zinc-500">
                      <span className="font-medium text-zinc-900">
                        {item.avg_daily_sales_7d.toFixed(1)}
                      </span>{" "}
                      / {item.avg_daily_sales_30d.toFixed(1)}
                      <span className="block text-[11px] text-zinc-400">
                        unit/hari
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right text-[13px] tabular-nums ${daysColor}`}
                    >
                      {item.days_of_stock === null ? (
                        "—"
                      ) : (
                        <>
                          {item.days_of_stock.toFixed(1)} hari
                          {item.days_of_stock > 60 && (
                            <span className="ml-1.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                              Slow
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.cls}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                        />
                        {badge.label}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackMessage(null);
                              setEditingProduct(item);
                            }}
                            title={`Edit ${item.sku}`}
                            aria-label={`Edit ${item.sku}`}
                            className="cursor-pointer rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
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
                            className="cursor-pointer rounded-md p-1.5 text-zinc-400 transition hover:bg-red-50 hover:text-red-600"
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

      {/* Modals CRUD & Import CSV (Admin Only) */}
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
