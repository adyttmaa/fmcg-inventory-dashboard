"use client";

import { useActionState, useEffect, useState } from "react";
import { Download, FileSpreadsheet, Upload, X } from "lucide-react";
import {
  importSalesCsvAction,
  type ImportCsvActionState,
} from "@/app/dashboard/actions";
import { buildSampleSalesCsv } from "@/lib/csv";

const INITIAL_STATE: ImportCsvActionState = {
  success: false,
  error: null,
  rowErrors: [],
  message: null,
};

interface ImportCsvModalProps {
  existingSkus: string[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ImportCsvModal({
  existingSkus,
  onClose,
  onSuccess,
}: ImportCsvModalProps) {
  const [state, formAction, isPending] = useActionState(
    importSalesCsvAction,
    INITIAL_STATE
  );
  const [selectedFileInfo, setSelectedFileInfo] = useState<{
    name: string;
    sizeKb: string;
    previewLines: string[];
    totalDataLines: number;
  } | null>(null);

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

  function handleDownloadTemplate() {
    const csvContent = buildSampleSalesCsv(existingSkus);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "template-penjualan-harian.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFileInfo(null);
      return;
    }

    const text = await file.text();
    const nonEmptyLines = text
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    setSelectedFileInfo({
      name: file.name,
      sizeKb: (file.size / 1024).toFixed(1),
      previewLines: nonEmptyLines.slice(0, 5),
      totalDataLines: Math.max(0, nonEmptyLines.length - 1),
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-csv-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3
              id="import-csv-title"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              Import Data Penjualan Harian (CSV)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Data pada tanggal dan SKU yang sama akan diperbarui secara
              otomatis tanpa duplikat.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Tutup modal"
            className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Panduan Format + Download Template */}
        <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              Format Kolom CSV:
            </span>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
            >
              <Download className="h-3 w-3" />
              Download Template CSV
            </button>
          </div>
          <pre className="mt-2.5 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]">
{`sku,sale_date,qty_sold
SKU-VS-001,2026-12-30,28
SKU-CF-001,2026-12-30,36`}
          </pre>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Mendukung format tanggal ISO maupun simpan ulang Excel. Kolom{" "}
            <code className="font-mono">revenue</code> opsional dan dihitung
            otomatis dari harga satuan produk.
          </p>
        </div>

        <form action={formAction} className="space-y-4">
          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400"
            >
              <p className="font-semibold">{state.error}</p>
              {state.rowErrors.length > 0 && (
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px]">
                  {state.rowErrors.map((errMsg) => (
                    <li key={errMsg}>{errMsg}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="csv-file"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Pilih File CSV <span className="text-red-500">*</span>
            </label>
            <label
              htmlFor="csv-file"
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-5 text-center transition hover:border-emerald-500"
            >
              <FileSpreadsheet
                className="mb-2 h-6 w-6 text-emerald-500"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {selectedFileInfo
                  ? `${selectedFileInfo.name} (${selectedFileInfo.sizeKb} KB)`
                  : "Klik untuk memilih file .csv"}
              </span>
              <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                {selectedFileInfo
                  ? `${selectedFileInfo.totalDataLines} baris data terdeteksi`
                  : "Maksimal 1 MB · Mendukung pemisah koma (,) dan titik koma (;)"}
              </span>
              <input
                id="csv-file"
                name="file"
                type="file"
                accept=".csv,text/csv"
                required
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {selectedFileInfo && selectedFileInfo.previewLines.length > 0 && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <p className="mb-1 text-[11px] font-medium text-[var(--text-muted)]">
                Pratinjau 5 baris pertama:
              </p>
              <pre className="overflow-x-auto font-mono text-[11px] text-[var(--text-primary)]">
                {selectedFileInfo.previewLines.join("\n")}
              </pre>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending || !selectedFileInfo}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {isPending ? "Mengimpor..." : "Unggah & Simpan Data"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
