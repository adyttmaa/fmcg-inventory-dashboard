import { createClient } from "@/lib/supabase/server";
import type {
  AiInsight,
  DailySalesTrendPoint,
  InventoryMetric,
  StockStatus,
} from "@/types/database";

/**
 * Normalisasi angka dari PostgreSQL NUMERIC (yang kadang diserialisasi sebagai
 * string oleh PostgREST untuk menjaga presisi) menjadi number JavaScript.
 */
function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function getInventoryMetrics(): Promise<{
  data: InventoryMetric[];
  error: string | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_inventory_metrics");

  if (error) {
    return { data: [], error: error.message };
  }

  const rows = Array.isArray(data) ? data : [];
  const normalized: InventoryMetric[] = rows.map((row) => ({
    id: String(row.id),
    sku: String(row.sku),
    name: String(row.name),
    brand: String(row.brand),
    category: String(row.category),
    stock_qty: toNumber(row.stock_qty),
    reorder_point: toNumber(row.reorder_point),
    unit_price: toNumber(row.unit_price),
    total_sold_7d: toNumber(row.total_sold_7d),
    total_sold_30d: toNumber(row.total_sold_30d),
    revenue_30d: toNumber(row.revenue_30d),
    avg_daily_sales_7d: toNumber(row.avg_daily_sales_7d),
    avg_daily_sales_30d: toNumber(row.avg_daily_sales_30d),
    days_of_stock:
      row.days_of_stock === null || row.days_of_stock === undefined
        ? null
        : toNumber(row.days_of_stock),
    stock_status: (row.stock_status as StockStatus) ?? "aman",
  }));

  return { data: normalized, error: null };
}

export async function getDailySalesTrend(
  days = 30,
  productId: string | null = null
): Promise<{
  data: DailySalesTrendPoint[];
  error: string | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_daily_sales_trend", {
    p_days: days,
    p_product_id: productId,
  });

  if (error) {
    return { data: [], error: error.message };
  }

  const rows = Array.isArray(data) ? data : [];
  const normalized: DailySalesTrendPoint[] = rows.map((row) => ({
    sale_date: String(row.sale_date),
    qty_sold: toNumber(row.qty_sold),
    revenue: toNumber(row.revenue),
    moving_avg_7d: toNumber(row.moving_avg_7d),
  }));

  return { data: normalized, error: null };
}

/**
 * Mengambil 1 hasil AI Insight terbaru dari tabel `public.ai_insights` (kolom JSONB).
 * Dapat dibaca oleh Admin maupun Viewer tanpa memanggil Gemini API lagi.
 */
export async function getLatestAiInsight(): Promise<{
  data: AiInsight | null;
  error: string | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_insights")
    .select("id, generated_by, summary_json, period_days, created_at")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<AiInsight>();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data ?? null, error: null };
}

export function formatCurrencyIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumberID(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}
