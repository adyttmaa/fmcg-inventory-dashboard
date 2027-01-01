"use client";

import { useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lightbulb,
  PackageCheck,
  RefreshCw,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { generateAiInsightAction } from "@/app/dashboard/actions";
import type { AiInsight } from "@/types/database";

interface AiInsightPanelProps {
  insight: AiInsight | null;
  isAdmin: boolean;
}

const RISK_BADGE: Record<
  "high" | "medium" | "low",
  { label: string; cls: string }
> = {
  high: { label: "Risiko Tinggi", cls: "bg-red-100 text-red-700" },
  medium: { label: "Risiko Sedang", cls: "bg-amber-100 text-amber-800" },
  low: { label: "Risiko Rendah", cls: "bg-slate-100 text-slate-700" },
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
        setError(result.error ?? "Gagal men-generate AI Insight.");
        return;
      }
      setSuccessMsg(result.message);
    });
  }

  const summary = insight?.summary_json ?? null;

  return (
    <section
      aria-label="AI Operational Insight"
      className="rounded-xl border border-emerald-200/80 bg-white p-6 shadow-sm"
    >
      {/* Header Panel */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                AI Operational Insight
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                Gemini AI
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {insight
                ? `Diperbarui ${formatTimestampID(insight.created_at)} · Periode ${insight.period_days} hari`
                : "Belum ada analisis tersimpan"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin ? (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isPending
                ? "Menganalisis data..."
                : "Generate AI Insight Baru"}
            </button>
          ) : (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-600">
              Menampilkan analisis tersimpan (Read-Only)
            </span>
          )}
        </div>
      </div>

      {/* Feedback Error / Sukses */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>{successMsg}</span>
        </div>
      )}

      {!summary ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada hasil AI Insight yang tersimpan.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isAdmin
              ? 'Klik tombol "Generate AI Insight Baru" untuk menghasilkan ringkasan stok dan rekomendasi restock.'
              : "Hubungi Admin Operasional untuk men-generate analisis terbaru."}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1. Executive Summary */}
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Ringkasan Eksekutif
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
              {summary.executive_summary}
            </p>
          </div>

          {/* 2. Priority Restock + Overstock & Action Items */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Kiri: Prioritas Restock */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="mb-3 flex items-center gap-2">
                <PackageCheck
                  className="h-4 w-4 text-red-600"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-slate-900">
                  Prioritas Restock ({summary.priority_restock.length})
                </h3>
              </div>

              {summary.priority_restock.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Tidak ada SKU dengan risiko kehabisan stok mendesak saat ini.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {summary.priority_restock.map((item) => {
                    const badge =
                      RISK_BADGE[item.risk_level] ?? RISK_BADGE.medium;
                    return (
                      <li
                        key={`${item.sku}-${item.risk_level}`}
                        className="rounded-lg border border-slate-200 bg-white p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                              {item.sku}
                            </span>
                            <span className="text-xs font-semibold text-slate-900">
                              {item.product_name}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {item.reason}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Kanan: Potensi Overstock + Action Items */}
            <div className="space-y-4">
              {/* Peringatan Overstock */}
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
                <div className="mb-2.5 flex items-center gap-2">
                  <TrendingDown
                    className="h-4 w-4 text-amber-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Peringatan Potensi Overstock (
                    {summary.overstock_alerts.length})
                  </h3>
                </div>

                {summary.overstock_alerts.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    Tidak ada indikasi overstock signifikan pada periode ini.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {summary.overstock_alerts.map((alert) => (
                      <li
                        key={alert.sku}
                        className="rounded-lg border border-amber-200/70 bg-white p-3"
                      >
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900">
                            {alert.sku}
                          </span>
                          <span className="text-xs font-semibold text-slate-900">
                            {alert.product_name}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {alert.suggestion}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Action Items */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="mb-2.5 flex items-center gap-2">
                  <Lightbulb
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Rekomendasi Tindakan Operasional
                  </h3>
                </div>
                <ol className="space-y-2">
                  {summary.action_items.map((action, index) => (
                    <li
                      key={`${index}-${action.slice(0, 20)}`}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800">
                        {index + 1}
                      </span>
                      <span>{action}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
