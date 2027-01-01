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
    cls: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
  menipis: {
    label: "Menipis",
    dot: "bg-amber-500",
    cls: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  aman: {
    label: "Aman",
    dot: "bg-emerald-500",
    cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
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
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      {/* Baris 1: Judul + Tombol Aksi Admin sejajar rapi di kanan */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Inventaris SKU &amp; Estimasi Ketahanan Stok
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Diurutkan berdasarkan prioritas restock. Days of Stock dihitung dari
            stok saat ini dibagi rata-rata penjualan harian 7 hari terakhir.
          </p>
        </div>

        {isAdmin && (
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setFeedbackMessage(null);
                setIsImportCsvOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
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
          className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-emerald-500/10 px-6 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-400"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {feedbackMessage}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            aria-label="Tutup notifikasi"
            className="cursor-pointer rounded p-0.5 hover:bg-emerald-500/15"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Baris 2: Filter Status (kiri) + Search & Kategori (kanan) */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-6 py-3.5 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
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
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium tabular-nums transition ${
                  active
                    ? "bg-emerald-600 text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}{" "}
                <span className={active ? "text-emerald-100" : "text-[var(--text-muted)]"}>
                  {counts[tab.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari SKU, produk, brand..."
              className="w-56 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter kategori produk"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-emerald-500 focus:outline-none"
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
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <tr>
              <th className="px-6 py-3.5">SKU</th>
              <th className="px-4 py-3.5">Produk</th>
              <th className="px-4 py-3.5">Kategori</th>
              <th className="px-4 py-3.5 text-right">Stok / ROP</th>
              <th className="px-4 py-3.5 text-right">Avg Jual (7h / 30h)</th>
              <th className="px-4 py-3.5 text-right">Days of Stock</th>
              <th className="px-4 py-3.5 text-center">Status</th>
              {isAdmin && <th className="px-6 py-3.5 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={totalColumns}
                  className="px-6 py-10 text-center text-sm text-[var(--text-muted)]"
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
                    ? "text-[var(--text-muted)]"
                    : item.days_of_stock <= 4
                    ? "font-semibold text-red-600 dark:text-red-400"
                    : item.days_of_stock <= 10
                    ? "font-medium text-amber-600 dark:text-amber-400"
                    : "text-[var(--text-primary)]";

                return (
                  <tr
                    key={item.id}
                    className="transition hover:bg-[var(--bg-hover)]"
                  >
                    <td className="px-6 py-4 font-mono text-xs text-[var(--text-muted)]">
                      {item.sku}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-[13px] font-medium text-[var(--text-primary)]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {item.brand}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs text-[var(--text-secondary)]">
                      {item.category}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {item.stock_qty.toLocaleString("id-ID")}{" "}
                        <span className="text-xs font-normal text-[var(--text-muted)]">
                          / {item.reorder_point.toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div className="ml-auto mt-1.5 h-1.5 w-20 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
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
                    <td className="px-4 py-4 text-right text-xs tabular-nums text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {item.avg_daily_sales_7d.toFixed(1)}
                      </span>{" "}
                      / {item.avg_daily_sales_30d.toFixed(1)}
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        unit/hari
                      </span>
                    </td>
                    <td
                      className={`px-4 py-4 text-right text-[13px] tabular-nums ${daysColor}`}
                    >
                      {item.days_of_stock === null ? (
                        "—"
                      ) : (
                        <>
                          {item.days_of_stock.toFixed(1)} hari
                          {item.days_of_stock > 60 && (
                            <span className="ml-1.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                              Slow
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                        />
                        {badge.label}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackMessage(null);
                              setEditingProduct(item);
                            }}
                            title={`Edit ${item.sku}`}
                            aria-label={`Edit ${item.sku}`}
                            className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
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
                            className="cursor-pointer rounded-md p-1.5 text-[var(--text-muted)] transition hover:bg-red-500/10 hover:text-red-500"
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
