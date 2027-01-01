"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUserProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseSalesCsv } from "@/lib/csv";
import { getInventoryMetrics } from "@/lib/analytics";
import { generateInventoryInsightWithGemini } from "@/lib/gemini";

export interface ProductActionState {
  success: boolean;
  error: string | null;
  message: string | null;
  timestamp?: number;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SKU_REGEX = /^[A-Z0-9][A-Z0-9-_]{1,39}$/;

interface ParsedProductInput {
  sku: string;
  name: string;
  brand: string;
  category: string;
  stock_qty: number;
  reorder_point: number;
  unit_price: number;
}

function parseProductFormData(
  formData: FormData
): { data: ParsedProductInput; error: null } | { data: null; error: string } {
  const sku = String(formData.get("sku") ?? "")
    .trim()
    .toUpperCase();
  const name = String(formData.get("name") ?? "").trim();
  const brand = String(formData.get("brand") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();

  const rawStock = String(formData.get("stock_qty") ?? "").trim();
  const rawReorder = String(formData.get("reorder_point") ?? "").trim();
  const rawPrice = String(formData.get("unit_price") ?? "").trim();

  if (!sku || !SKU_REGEX.test(sku)) {
    return {
      data: null,
      error:
        "SKU wajib diisi (2–40 karakter, hanya huruf kapital, angka, tanda '-' atau '_'). Contoh: SKU-VS-004.",
    };
  }
  if (!name || name.length > 120) {
    return {
      data: null,
      error: "Nama produk wajib diisi (maksimal 120 karakter).",
    };
  }
  if (!brand || brand.length > 60) {
    return { data: null, error: "Brand wajib diisi (maksimal 60 karakter)." };
  }
  if (!category || category.length > 60) {
    return {
      data: null,
      error: "Kategori wajib diisi (maksimal 60 karakter).",
    };
  }

  const stockQty = Number(rawStock);
  const reorderPoint = Number(rawReorder);
  const unitPrice = Number(rawPrice);

  if (
    rawStock === "" ||
    !Number.isInteger(stockQty) ||
    stockQty < 0
  ) {
    return {
      data: null,
      error: "Stok saat ini harus berupa bilangan bulat minimal 0.",
    };
  }
  if (
    rawReorder === "" ||
    !Number.isInteger(reorderPoint) ||
    reorderPoint < 0
  ) {
    return {
      data: null,
      error: "Reorder point harus berupa bilangan bulat minimal 0.",
    };
  }
  if (
    rawPrice === "" ||
    !Number.isFinite(unitPrice) ||
    unitPrice < 0
  ) {
    return {
      data: null,
      error: "Harga satuan harus berupa angka minimal 0.",
    };
  }

  return {
    data: {
      sku,
      name,
      brand,
      category,
      stock_qty: stockQty,
      reorder_point: reorderPoint,
      unit_price: Math.round(unitPrice * 100) / 100,
    },
    error: null,
  };
}

/**
 * Verifikasi ulang role Admin di sisi server (Lapis 2 Defense in Depth).
 * Padanan Laravel Gate/Policy sebelum menyentuh database.
 */
async function ensureAdmin(): Promise<string | null> {
  const user = await getCurrentUserProfile();
  if (!user) {
    return "Sesi login berakhir. Silakan masuk kembali.";
  }
  if (user.role !== "admin") {
    return "Akses ditolak. Hanya Admin Operasional yang dapat mengubah data produk.";
  }
  return null;
}

export async function createProductAction(
  _prevState: ProductActionState,
  formData: FormData
): Promise<ProductActionState> {
  const authError = await ensureAdmin();
  if (authError) {
    return { success: false, error: authError, message: null };
  }

  const parsed = parseProductFormData(formData);
  if (parsed.error !== null) {
    return { success: false, error: parsed.error, message: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("products").insert(parsed.data);

  if (error) {
    // PostgreSQL 23505 = unique_violation (SKU duplikat)
    if (error.code === "23505") {
      return {
        success: false,
        error: `SKU "${parsed.data.sku}" sudah terdaftar. Gunakan kode SKU lain.`,
        message: null,
      };
    }
    return {
      success: false,
      error: `Gagal menyimpan produk: ${error.message}`,
      message: null,
    };
  }

  revalidatePath("/dashboard");
  return {
    success: true,
    error: null,
    message: `Produk ${parsed.data.sku} berhasil ditambahkan.`,
    timestamp: Date.now(),
  };
}

export async function updateProductAction(
  _prevState: ProductActionState,
  formData: FormData
): Promise<ProductActionState> {
  const authError = await ensureAdmin();
  if (authError) {
    return { success: false, error: authError, message: null };
  }

  const productId = String(formData.get("id") ?? "").trim();
  if (!UUID_REGEX.test(productId)) {
    return { success: false, error: "ID produk tidak valid.", message: null };
  }

  const parsed = parseProductFormData(formData);
  if (parsed.error !== null) {
    return { success: false, error: parsed.error, message: null };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update(parsed.data)
    .eq("id", productId);

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: `SKU "${parsed.data.sku}" sudah digunakan oleh produk lain.`,
        message: null,
      };
    }
    return {
      success: false,
      error: `Gagal memperbarui produk: ${error.message}`,
      message: null,
    };
  }

  revalidatePath("/dashboard");
  return {
    success: true,
    error: null,
    message: `Produk ${parsed.data.sku} berhasil diperbarui.`,
    timestamp: Date.now(),
  };
}

export async function deleteProductAction(
  productId: string
): Promise<{ success: boolean; error: string | null }> {
  const authError = await ensureAdmin();
  if (authError) {
    return { success: false, error: authError };
  }

  if (!UUID_REGEX.test(productId)) {
    return { success: false, error: "ID produk tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);

  if (error) {
    return {
      success: false,
      error: `Gagal menghapus produk: ${error.message}`,
    };
  }

  revalidatePath("/dashboard");
  return { success: true, error: null };
}

export interface ImportCsvActionState {
  success: boolean;
  error: string | null;
  rowErrors: string[];
  message: string | null;
  timestamp?: number;
}

const MAX_CSV_BYTES = 1024 * 1024; // 1 MB

/**
 * Server Action untuk Import CSV penjualan harian menggunakan UPSERT PostgreSQL
 * (`ON CONFLICT (product_id, sale_date) DO UPDATE`).
 * Padanan `Sale::upsert(...)` di Laravel.
 */
export async function importSalesCsvAction(
  _prevState: ImportCsvActionState,
  formData: FormData
): Promise<ImportCsvActionState> {
  const authError = await ensureAdmin();
  if (authError) {
    return { success: false, error: authError, rowErrors: [], message: null };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return {
      success: false,
      error: "Pilih file CSV terlebih dahulu sebelum mengunggah.",
      rowErrors: [],
      message: null,
    };
  }

  if (!file.name.toLowerCase().endsWith(".csv")) {
    return {
      success: false,
      error: "Format file tidak didukung. Unggah file berekstensi .csv.",
      rowErrors: [],
      message: null,
    };
  }

  if (file.size > MAX_CSV_BYTES) {
    return {
      success: false,
      error: "Ukuran file terlalu besar (maksimal 1 MB).",
      rowErrors: [],
      message: null,
    };
  }

  const csvText = await file.text();
  const parsed = parseSalesCsv(csvText);

  if (parsed.errors.length > 0) {
    return {
      success: false,
      error: `Ditemukan ${parsed.errors.length} kesalahan format pada file CSV. Perbaiki terlebih dahulu sebelum mengimpor.`,
      rowErrors: parsed.errors.slice(0, 10),
      message: null,
    };
  }

  if (parsed.rows.length === 0) {
    return {
      success: false,
      error: "Tidak ada baris data penjualan yang valid untuk diimpor.",
      rowErrors: [],
      message: null,
    };
  }

  // Ambil master SKU & unit_price dari PostgreSQL untuk pemetaan SKU -> product_id
  const supabase = await createClient();
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, sku, unit_price");

  if (productsError) {
    return {
      success: false,
      error: `Gagal membaca daftar SKU produk: ${productsError.message}`,
      rowErrors: [],
      message: null,
    };
  }

  const productMap = new Map<string, { id: string; unitPrice: number }>();
  for (const p of products ?? []) {
    productMap.set(String(p.sku).toUpperCase(), {
      id: String(p.id),
      unitPrice: Number(p.unit_price) || 0,
    });
  }

  const unknownSkuErrors: string[] = [];
  // Deduplikasi per (product_id, sale_date) dalam file yang sama agar tidak memicu
  // error PostgreSQL: "ON CONFLICT DO UPDATE command cannot affect row a second time"
  const dedupMap = new Map<
    string,
    {
      product_id: string;
      sale_date: string;
      qty_sold: number;
      revenue: number;
    }
  >();

  let intraFileDuplicates = 0;

  for (const row of parsed.rows) {
    const matched = productMap.get(row.sku);
    if (!matched) {
      unknownSkuErrors.push(
        `Baris ${row.lineNumber}: SKU "${row.sku}" tidak ditemukan di master produk.`
      );
      continue;
    }

    const key = `${matched.id}::${row.sale_date}`;
    if (dedupMap.has(key)) {
      intraFileDuplicates++;
    }

    const computedRevenue =
      row.revenue !== null
        ? row.revenue
        : Math.round(row.qty_sold * matched.unitPrice * 100) / 100;

    dedupMap.set(key, {
      product_id: matched.id,
      sale_date: row.sale_date,
      qty_sold: row.qty_sold,
      revenue: computedRevenue,
    });
  }

  if (unknownSkuErrors.length > 0) {
    return {
      success: false,
      error: `${unknownSkuErrors.length} baris menggunakan SKU yang belum terdaftar di tabel produk.`,
      rowErrors: unknownSkuErrors.slice(0, 10),
      message: null,
    };
  }

  const upsertPayload = Array.from(dedupMap.values());

  const { error: upsertError } = await supabase
    .from("sales")
    .upsert(upsertPayload, {
      onConflict: "product_id,sale_date",
    });

  if (upsertError) {
    return {
      success: false,
      error: `Gagal melakukan upsert penjualan: ${upsertError.message}`,
      rowErrors: [],
      message: null,
    };
  }

  revalidatePath("/dashboard");

  const dupNote =
    intraFileDuplicates > 0
      ? ` (${intraFileDuplicates} baris ganda di dalam file otomatis dirapikan)`
      : "";

  return {
    success: true,
    error: null,
    rowErrors: [],
    message: `Berhasil mengimpor (upsert) ${upsertPayload.length} baris penjualan harian${dupNote}. Grafik & estimasi Days of Stock telah diperbarui.`,
    timestamp: Date.now(),
  };
}

export interface GenerateInsightResult {
  success: boolean;
  error: string | null;
  message: string | null;
}

/**
 * Server Action untuk men-generate AI Insight baru memakai Gemini API
 * dan menyimpannya ke kolom JSONB `public.ai_insights`.
 * Hanya dapat dipanggil oleh Admin (dijaga UI + Server Action + RLS).
 */
export async function generateAiInsightAction(): Promise<GenerateInsightResult> {
  const user = await getCurrentUserProfile();
  if (!user) {
    return {
      success: false,
      error: "Sesi login berakhir. Silakan masuk kembali.",
      message: null,
    };
  }
  if (user.role !== "admin") {
    return {
      success: false,
      error:
        "Akses ditolak. Hanya Admin Operasional yang dapat men-generate AI Insight baru.",
      message: null,
    };
  }

  const { data: metrics, error: metricsError } = await getInventoryMetrics();
  if (metricsError) {
    return {
      success: false,
      error: `Gagal mengambil data metrik inventaris: ${metricsError}`,
      message: null,
    };
  }

  if (metrics.length === 0) {
    return {
      success: false,
      error: "Belum ada data produk untuk dianalisis.",
      message: null,
    };
  }

  const { data: summaryJson, error: geminiError } =
    await generateInventoryInsightWithGemini(metrics);

  if (geminiError || !summaryJson) {
    return {
      success: false,
      error: geminiError ?? "Gagal menghasilkan AI Insight.",
      message: null,
    };
  }

  const supabase = await createClient();
  const { error: insertError } = await supabase.from("ai_insights").insert({
    generated_by: user.id,
    period_days: 30,
    summary_json: summaryJson,
  });

  if (insertError) {
    return {
      success: false,
      error: `AI Insight berhasil dibuat tetapi gagal disimpan ke database: ${insertError.message}`,
      message: null,
    };
  }

  revalidatePath("/dashboard");
  return {
    success: true,
    error: null,
    message:
      "AI Insight terbaru berhasil dibuat dari data inventaris saat ini dan disimpan ke database.",
  };
}
