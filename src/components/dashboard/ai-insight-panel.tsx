"use client";

import { useState, useTransition } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { generateAiInsightAction } from "@/app/dashboard/actions";
import type { AiInsight } from "@/types/database";

interface AiInsightPanelProps {
  insight: AiInsight | null;
  isAdmin: boolean;
}

const RISK_STYLE: Record<
  "high" | "medium" | "low",
  { label: string; dot: string; badge: string }
> = {
  high: {
    label: "Tinggi",
    dot: "bg-red-500",
    badge: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
  medium: {
    label: "Sedang",
    dot: "bg-amber-500",
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  low: {
    label: "Rendah",
    dot: "bg-slate-400",
    badge: "bg-slate-500/10 text-[var(--text-secondary)]",
  },
};

function formatTimestampID(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function AiInsightPanel({ insight, isAdmin }: AiInsightPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function handleGenerate() {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const result = await generateAiInsightAction();
      if (!result.success) {
        setError(result.error ?? "Gagal memperbarui analisis operasional.");
        return;
      }
      setSuccessMsg("Analisis operasional berhasil diperbarui.");
    });
  }

  const summary = insight?.summary_json ?? null;

  return (
    <section
      id="analisis-ai"
      aria-label="Analisis & Rekomendasi Operasional"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-emerald-500"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Analisis &amp; Rekomendasi Operasional
            </h2>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {insight
              ? `Diperbarui ${formatTimestampID(insight.created_at)} · Evaluasi ${insight.period_days} hari terakhir`
              : "Belum ada analisis tersimpan"}
          </p>
        </div>

        <div className="shrink-0">
          {isAdmin ? (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isPending ? "Menganalisis..." : "Perbarui Analisis"}
            </button>
          ) : (
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-muted)]">
              Analisis tersimpan
            </span>
          )}
        </div>
      </div>

      {/* Feedback */}
      {(error || successMsg) && (
        <div className="border-b border-[var(--border-subtle)] px-6 py-3.5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-red-600 dark:text-red-400"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div
              role="status"
              className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      )}

      {!summary ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Belum ada analisis operasional yang tersimpan.
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {isAdmin
              ? 'Klik "Perbarui Analisis" untuk merangkum prioritas restock dan potensi overstock.'
              : "Analisis akan tampil di sini setelah diperbarui oleh Admin Operasional."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {/* Baris 1: Prioritas Restock & Potensi Overstock (2 Kolom Lega) */}
          <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {/* Prioritas Restock */}
            <div className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Prioritas Restock
                </h3>
                <span className="text-xs tabular-nums text-[var(--text-muted)]">
                  {summary.priority_restock.length} SKU
                </span>
              </div>

              {summary.priority_restock.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  Tidak ada SKU dengan risiko kehabisan stok mendesak saat ini.
                </p>
              ) : (
                <ul className="space-y-3">
                  {summary.priority_restock.map((item) => {
                    const risk = RISK_STYLE[item.risk_level] ?? RISK_STYLE.medium;
                    return (
                      <li
                        key={`${item.sku}-${item.risk_level}`}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-medium text-[var(--text-muted)]">
                              {item.sku}
                            </span>
                            <span className="text-sm font-semibold text-[var(--text-primary)]">
                              {item.product_name}
                            </span>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${risk.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${risk.dot}`}
                            />
                            {risk.label}
                          </span>
                        </div>
                        <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                          {item.reason}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Potensi Overstock */}
            <div className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Potensi Overstock (Slow-Moving)
                </h3>
                <span className="text-xs tabular-nums text-[var(--text-muted)]">
                  {summary.overstock_alerts.length} SKU
                </span>
              </div>

              {summary.overstock_alerts.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  Tidak ada indikasi penumpukan stok signifikan pada periode ini.
                </p>
              ) : (
                <ul className="space-y-3">
                  {summary.overstock_alerts.map((alert) => (
                    <li
                      key={alert.sku}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-medium text-amber-600 dark:text-amber-400">
                          {alert.sku}
                        </span>
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {alert.product_name}
                        </span>
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {alert.suggestion}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Baris 2: Kartu Horizontal Langkah Tindak Lanjut (Adaptasi "Three moves that change this") */}
          {summary.action_items.length > 0 && (
            <div className="p-6">
              <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Langkah Tindak Lanjut Operasional
              </h3>
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                {summary.action_items.map((action, index) => (
                  <div
                    key={`${index}-${action.slice(0, 20)}`}
                    className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 transition hover:border-[var(--border-strong)]"
                  >
                    <div>
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/15 text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          0{index + 1}
                        </span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-[13px] leading-relaxed text-[var(--text-primary)]">
                        {action}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
