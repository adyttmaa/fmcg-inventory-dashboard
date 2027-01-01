"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, Sparkles } from "lucide-react";
import { generateAiInsightAction } from "@/app/dashboard/actions";
import type { AiInsight } from "@/types/database";

interface AiInsightPanelProps {
  insight: AiInsight | null;
  isAdmin: boolean;
}

const RISK_STYLE: Record<
  "high" | "medium" | "low",
  { label: string; dot: string; text: string }
> = {
  high: { label: "Tinggi", dot: "bg-red-500", text: "text-red-700" },
  medium: { label: "Sedang", dot: "bg-amber-500", text: "text-amber-700" },
  low: { label: "Rendah", dot: "bg-zinc-400", text: "text-zinc-600" },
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
      aria-label="Ringkasan Analisis Operasional"
      className="rounded-xl border border-zinc-200/80 bg-white"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-zinc-200/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-emerald-700"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-zinc-950">
              Ringkasan Analisis Operasional
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isPending ? "Menganalisis..." : "Perbarui Analisis"}
            </button>
          ) : (
            <span className="text-xs text-zinc-400">Analisis tersimpan</span>
          )}
        </div>
      </div>

      {/* Feedback */}
      {(error || successMsg) && (
        <div className="border-b border-zinc-200/80 px-6 py-3">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-red-700"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div
              role="status"
              className="flex items-center gap-2 text-xs font-medium text-emerald-700"
            >
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      )}

      {!summary ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-zinc-700">
            Belum ada analisis operasional yang tersimpan.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {isAdmin
              ? 'Klik "Perbarui Analisis" untuk merangkum prioritas restock dan potensi overstock.'
              : "Analisis akan tampil di sini setelah diperbarui oleh Admin Operasional."}
          </p>
        </div>
      ) : (
        <div>
          {/* Executive Summary Lead */}
          <div className="border-b border-zinc-200/80 px-6 py-4">
            <p className="border-l-2 border-emerald-700 pl-3.5 text-[13px] leading-relaxed text-zinc-700">
              {summary.executive_summary}
            </p>
          </div>

          {/* 2-Column Structured Briefing */}
          <div className="grid grid-cols-1 divide-y divide-zinc-200/80 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {/* Left: Prioritas Restock */}
            <div className="p-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Prioritas Restock
                </h3>
                <span className="text-xs tabular-nums text-zinc-400">
                  {summary.priority_restock.length} SKU
                </span>
              </div>

              {summary.priority_restock.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Tidak ada SKU dengan risiko kehabisan stok mendesak saat ini.
                </p>
              ) : (
                <ul className="divide-y divide-zinc-100">
                  {summary.priority_restock.map((item) => {
                    const risk = RISK_STYLE[item.risk_level] ?? RISK_STYLE.medium;
                    return (
                      <li
                        key={`${item.sku}-${item.risk_level}`}
                        className="py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-medium text-zinc-500">
                              {item.sku}
                            </span>
                            <span className="text-xs font-semibold text-zinc-900">
                              {item.product_name}
                            </span>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${risk.text}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${risk.dot}`}
                            />
                            {risk.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                          {item.reason}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Right: Overstock & Action Items */}
            <div className="divide-y divide-zinc-200/80">
              <div className="p-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Potensi Overstock
                  </h3>
                  <span className="text-xs tabular-nums text-zinc-400">
                    {summary.overstock_alerts.length} SKU
                  </span>
                </div>

                {summary.overstock_alerts.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    Tidak ada indikasi penumpukan stok signifikan.
                  </p>
                ) : (
                  <ul className="divide-y divide-zinc-100">
                    {summary.overstock_alerts.map((alert) => (
                      <li
                        key={alert.sku}
                        className="py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-medium text-zinc-500">
                            {alert.sku}
                          </span>
                          <span className="text-xs font-semibold text-zinc-900">
                            {alert.product_name}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                          {alert.suggestion}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-6">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Langkah Tindak Lanjut
                </h3>
                <ol className="space-y-2">
                  {summary.action_items.map((action, index) => (
                    <li
                      key={`${index}-${action.slice(0, 20)}`}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-700"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-zinc-100 text-[10px] font-semibold tabular-nums text-zinc-600">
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
