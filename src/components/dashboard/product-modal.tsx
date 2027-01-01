"use client";

import { useActionState, useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
  type ProductActionState,
} from "@/app/dashboard/actions";
import type { InventoryMetric } from "@/types/database";

const INITIAL_STATE: ProductActionState = {
  success: false,
  error: null,
  message: null,
};

interface ProductModalProps {
  mode: "create" | "edit";
  product?: InventoryMetric | null;
  existingCategories: string[];
  existingBrands: string[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ProductModal({
  mode,
  product,
  existingCategories,
  existingBrands,
  onClose,
  onSuccess,
}: ProductModalProps) {
  const actionFn =
    mode === "create" ? createProductAction : updateProductAction;
  const [state, formAction, isPending] = useActionState(
    actionFn,
    INITIAL_STATE
  );

  useEffect(() => {
    if (state.success && state.message) {
      onSuccess(state.message);
    }
  }, [state.success, state.message, state.timestamp, onSuccess]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPending, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3
              id="product-modal-title"
              className="text-sm font-semibold text-zinc-950"
            >
              {mode === "create" ? "Tambah Produk SKU Baru" : "Edit Produk & Stok"}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              {mode === "create"
                ? "Tambahkan produk baru ke dalam daftar inventaris produk."
                : `Memperbarui detail dan stok untuk ${product?.sku}.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Tutup modal"
            className="cursor-pointer rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form action={formAction} className="space-y-4">
          {mode === "edit" && product && (
            <input type="hidden" name="id" value={product.id} />
          )}

          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-700"
            >
              {state.error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sku"
                className="mb-1 block text-xs font-medium text-zinc-700"
              >
                Kode SKU <span className="text-red-500">*</span>
              </label>
              <input
                id="sku"
                name="sku"
                type="text"
                required
                defaultValue={product?.sku ?? ""}
                placeholder="SKU-VS-004"
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs uppercase text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="brand"
                className="mb-1 block text-xs font-medium text-zinc-700"
              >
                Brand <span className="text-red-500">*</span>
              </label>
              <input
                id="brand"
                name="brand"
                type="text"
                required
                list="brand-suggestions"
                defaultValue={product?.brand ?? ""}
                placeholder="VitaSlim"
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
              <datalist id="brand-suggestions">
                {existingBrands.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label
              htmlFor="name"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              Nama Produk <span className="text-red-500">*</span>
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              defaultValue={product?.name ?? ""}
              placeholder="Contoh: VitaSlim Almond Milk Unsweetened 1L"
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="mb-1 block text-xs font-medium text-zinc-700"
            >
              Kategori <span className="text-red-500">*</span>
            </label>
            <input
              id="category"
              name="category"
              type="text"
              required
              list="category-suggestions"
              defaultValue={product?.category ?? ""}
              placeholder="Contoh: Susu Tinggi Kalsium"
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
            <datalist id="category-suggestions">
              {existingCategories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="stock_qty"
                className="mb-1 block text-xs font-medium text-zinc-700"
              >
                Stok Saat Ini <span className="text-red-500">*</span>
              </label>
              <input
                id="stock_qty"
                name="stock_qty"
                type="number"
                min={0}
                step={1}
                required
                defaultValue={product?.stock_qty ?? 0}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs tabular-nums text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reorder_point"
                className="mb-1 block text-xs font-medium text-zinc-700"
              >
                Reorder Point <span className="text-red-500">*</span>
              </label>
              <input
                id="reorder_point"
                name="reorder_point"
                type="number"
                min={0}
                step={1}
                required
                defaultValue={product?.reorder_point ?? 50}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs tabular-nums text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="unit_price"
                className="mb-1 block text-xs font-medium text-zinc-700"
              >
                Harga Satuan (Rp) <span className="text-red-500">*</span>
              </label>
              <input
                id="unit_price"
                name="unit_price"
                type="number"
                min={0}
                step="any"
                required
                defaultValue={product?.unit_price ?? 0}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs tabular-nums text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="cursor-pointer rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="cursor-pointer rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending
                ? "Menyimpan..."
                : mode === "create"
                ? "Simpan Produk"
                : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteProductModalProps {
  product: InventoryMetric;
  onClose: () => void;
  onDeleted: (message: string) => void;
}

export function DeleteProductModal({
  product,
  onClose,
  onDeleted,
}: DeleteProductModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isDeleting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDeleting, onClose]);

  async function handleConfirmDelete() {
    setIsDeleting(true);
    setError(null);
    const result = await deleteProductAction(product.id);
    if (!result.success) {
      setError(result.error ?? "Gagal menghapus produk.");
      setIsDeleting(false);
      return;
    }
    onDeleted(`Produk ${product.sku} berhasil dihapus.`);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-inset ring-red-200">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="delete-modal-title"
              className="text-sm font-semibold text-zinc-950"
            >
              Hapus Produk {product.sku}?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              Kamu akan menghapus{" "}
              <span className="font-semibold text-zinc-900">{product.name}</span>
              . Tindakan ini bersifat permanen dan seluruh riwayat penjualan
              yang terkait dengan produk ini juga akan ikut terhapus.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="cursor-pointer rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={isDeleting}
            className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? "Menghapus..." : "Hapus Permanen"}
          </button>
        </div>
      </div>
    </div>
  );
}
