import type {
  AiInsightSummary,
  InventoryMetric,
  PriorityRestockItem,
  OverstockAlertItem,
} from "@/types/database";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const INSIGHT_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    executive_summary: {
      type: "STRING",
      description:
        "Ringkasan eksekutif 2-3 kalimat dalam Bahasa Indonesia tentang kondisi stok & tren penjualan 30 hari terakhir.",
    },
    priority_restock: {
      type: "ARRAY",
      description:
        "Daftar maksimal 5 SKU yang paling mendesak untuk segera di-restock berdasarkan stok, reorder point, dan days_of_stock.",
      items: {
        type: "OBJECT",
        properties: {
          sku: { type: "STRING" },
          product_name: { type: "STRING" },
          risk_level: {
            type: "STRING",
            enum: ["high", "medium", "low"],
          },
          reason: {
            type: "STRING",
            description:
              "Alasan singkat dengan menyebutkan angka stok dan rata-rata penjualan/days_of_stock dari data.",
          },
        },
        required: ["sku", "product_name", "risk_level", "reason"],
      },
    },
    overstock_alerts: {
      type: "ARRAY",
      description:
        "Daftar maksimal 3 SKU slow-moving dengan days_of_stock tinggi (> 45 hari) yang berisiko overstock atau mendekati kedaluwarsa.",
      items: {
        type: "OBJECT",
        properties: {
          sku: { type: "STRING" },
          product_name: { type: "STRING" },
          suggestion: {
            type: "STRING",
            description:
              "Saran operasional singkat (mis. promosi bundling, evaluasi pengadaan) dalam Bahasa Indonesia.",
          },
        },
        required: ["sku", "product_name", "suggestion"],
      },
    },
    action_items: {
      type: "ARRAY",
      description:
        "3 hingga 5 langkah tindakan operasional konkret dan terurut prioritas untuk tim supply chain hari ini.",
      items: { type: "STRING" },
    },
  },
  required: [
    "executive_summary",
    "priority_restock",
    "overstock_alerts",
    "action_items",
  ],
};

function sanitizeRiskLevel(value: unknown): "high" | "medium" | "low" {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  return "medium";
}

function parseAndValidateSummary(rawJsonText: string): AiInsightSummary | null {
  try {
    const parsed = JSON.parse(rawJsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const executiveSummary =
      typeof parsed.executive_summary === "string"
        ? parsed.executive_summary.trim()
        : "";

    if (!executiveSummary) {
      return null;
    }

    const priorityRestock: PriorityRestockItem[] = Array.isArray(
      parsed.priority_restock
    )
      ? parsed.priority_restock
          .filter((item): item is Record<string, unknown> =>
            Boolean(item && typeof item === "object")
          )
          .slice(0, 5)
          .map((item) => ({
            sku: String(item.sku ?? "").trim(),
            product_name: String(item.product_name ?? "").trim(),
            risk_level: sanitizeRiskLevel(item.risk_level),
            reason: String(item.reason ?? "").trim(),
          }))
          .filter((item) => item.sku && item.reason)
      : [];

    const overstockAlerts: OverstockAlertItem[] = Array.isArray(
      parsed.overstock_alerts
    )
      ? parsed.overstock_alerts
          .filter((item): item is Record<string, unknown> =>
            Boolean(item && typeof item === "object")
          )
          .slice(0, 4)
          .map((item) => ({
            sku: String(item.sku ?? "").trim(),
            product_name: String(item.product_name ?? "").trim(),
            suggestion: String(item.suggestion ?? "").trim(),
          }))
          .filter((item) => item.sku && item.suggestion)
      : [];

    const actionItems: string[] = Array.isArray(parsed.action_items)
      ? parsed.action_items
          .map((item) => String(item ?? "").trim())
          .filter(Boolean)
          .slice(0, 6)
      : [];

    return {
      executive_summary: executiveSummary,
      priority_restock: priorityRestock,
      overstock_alerts: overstockAlerts,
      action_items: actionItems,
    };
  } catch {
    return null;
  }
}

/**
 * Memanggil Google Gemini REST API di sisi server menggunakan `GEMINI_API_KEY`
 * (dikirim melalui header `x-goog-api-key`, bukan query URL) dengan
 * `responseSchema` agar output terjamin berformat JSON terstruktur.
 */
export async function generateInventoryInsightWithGemini(
  metrics: InventoryMetric[]
): Promise<{ data: AiInsightSummary | null; error: string | null }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error("[Gemini] Missing GEMINI_API_KEY environment variable.");
    return {
      data: null,
      error:
        "Layanan analisis AI belum dikonfigurasi pada server. Hubungi administrator.",
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  // Ringkas data inventaris aktual dari PostgreSQL agar prompt hemat token & faktual
  const compactData = {
    total_sku: metrics.length,
    critical_count: metrics.filter((m) => m.stock_status === "kritis").length,
    warning_count: metrics.filter((m) => m.stock_status === "menipis").length,
    total_stock_units: metrics.reduce((acc, m) => acc + m.stock_qty, 0),
    total_sold_7d: metrics.reduce((acc, m) => acc + m.total_sold_7d, 0),
    total_sold_30d: metrics.reduce((acc, m) => acc + m.total_sold_30d, 0),
    skus: metrics.map((m) => ({
      sku: m.sku,
      name: m.name,
      brand: m.brand,
      category: m.category,
      stock_qty: m.stock_qty,
      reorder_point: m.reorder_point,
      avg_daily_sales_7d: m.avg_daily_sales_7d,
      avg_daily_sales_30d: m.avg_daily_sales_30d,
      total_sold_30d: m.total_sold_30d,
      days_of_stock: m.days_of_stock,
      stock_status: m.stock_status,
    })),
  };

  const requestBody = {
    systemInstruction: {
      parts: [
        {
          text: "Kamu adalah analis Supply Chain & Inventory FMCG produk kesehatan dan nutrisi. Analisis data stok dan penjualan berikut dalam Bahasa Indonesia yang ringkas, profesional, dan langsung dapat ditindaklanjuti. PENTING: Hanya sebutkan kode SKU, nama produk, dan angka yang benar-benar ada pada data JSON yang diberikan — jangan pernah mengarang SKU atau angka baru.",
        },
      ],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Berikut data aktual inventaris & penjualan 30 hari terakhir:\n${JSON.stringify(
              compactData
            )}\n\nHasilkan analisis restock, peringatan potensi overstock (produk slow-moving), dan rekomendasi tindakan operasional.`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: INSIGHT_RESPONSE_SCHEMA,
    },
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      console.error(`[Gemini] HTTP ${response.status} for model ${model}:`, errBody.slice(0, 300));

      if (response.status === 401 || response.status === 403) {
        return {
          data: null,
          error:
            "Autentikasi layanan AI ditolak. Periksa kembali konfigurasi API key di server.",
        };
      }
      if (response.status === 429) {
        return {
          data: null,
          error:
            "Batas kuota (rate limit) layanan AI sementara tercapai. Tunggu beberapa saat lalu coba lagi.",
        };
      }
      if (response.status === 404) {
        return {
          data: null,
          error:
            "Model AI yang dikonfigurasi sedang tidak tersedia. Silakan coba lagi nanti.",
        };
      }
      return {
        data: null,
        error: "Layanan analisis AI sedang mengalami gangguan. Silakan coba lagi.",
      };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };

    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    const answerPart =
      parts.find((part) => !part.thought && typeof part.text === "string") ??
      parts[0];
    const rawText = answerPart?.text;
    if (!rawText) {
      return {
        data: null,
        error: "Gemini API tidak mengembalikan konten analisis. Coba lagi.",
      };
    }

    const validated = parseAndValidateSummary(rawText);
    if (!validated) {
      return {
        data: null,
        error:
          "Format JSON dari Gemini API tidak sesuai skema yang diharapkan. Coba generate ulang.",
      };
    }

    return { data: validated, error: null };
  } catch (err) {
    if ((err as Error).name === "TimeoutError") {
      return {
        data: null,
        error:
          "Permintaan ke Gemini API melebihi batas waktu (30 detik). Periksa koneksi internet dan coba lagi.",
      };
    }
    return {
      data: null,
      error: `Gagal terhubung ke Gemini API: ${(err as Error).message}`,
    };
  }
}
