-- ============================================================================
-- seed.sql
-- Data Dummy Realistis Produk FMCG Kesehatan & Nutrisi + 30 Hari Penjualan
-- Jalankan SETELAH 001_initial_schema.sql di Supabase SQL Editor.
-- Aman dijalankan ulang (idempotent menggunakan ON CONFLICT).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SEED 12 PRODUK FMCG (Variasi status: Kritis, Menipis, Aman, & Slow-Moving)
-- ----------------------------------------------------------------------------
INSERT INTO public.products (sku, name, brand, category, stock_qty, reorder_point, unit_price)
VALUES
  -- Status KRITIS (stok jauh di bawah reorder point, perputaran cepat)
  ('SKU-VS-001', 'VitaSlim Classic Sweetener 50 Sachet',       'VitaSlim',  'Pemanis Rendah Kalori', 45,  150, 42500.00),
  ('SKU-CF-001', 'C-Fresh Jeruk Peras Vit C 10 Sachet',        'C-Fresh',   'Minuman Vitamin',       80,  220, 16500.00),
  ('SKU-CP-001', 'CalciPro Active Cokelat 500g',               'CalciPro',  'Susu Tinggi Kalsium',   38,  110, 79000.00),

  -- Status MENIPIS (stok mendekati atau sedikit di bawah reorder point)
  ('SKU-VS-002', 'VitaSlim Stevia Natural 40 Sachet',          'VitaSlim',  'Pemanis Rendah Kalori', 95,  110, 48000.00),
  ('SKU-PF-001', 'ProFit Whey Vanilla Protein 250g',           'ProFit',    'Suplemen Protein',      62,   75, 115000.00),
  ('SKU-CP-002', 'CalciPro Teen Vanilla Caramel 500g',         'CalciPro',  'Susu Tinggi Kalsium',   88,  100, 74500.00),
  ('SKU-KL-001', 'KopiLite Avocado Less Sugar 10 Sachet',      'KopiLite',  'Kopi Rendah Gula',      120, 130, 24000.00),

  -- Status AMAN (stok sehat untuk 2–4 minggu)
  ('SKU-CF-002', 'C-Fresh Mangga Madu Vit C 10 Sachet',        'C-Fresh',   'Minuman Vitamin',       340, 160, 16500.00),
  ('SKU-PF-002', 'ProFit Plant Protein Choco 250g',            'ProFit',    'Suplemen Protein',      210,  80, 125000.00),
  ('SKU-VS-003', 'VitaSlim Kecap Manis Bebas Gula 200ml',      'VitaSlim',  'Bumbu Sehat',           260, 100, 29500.00),

  -- Status AMAN / POTENSI OVERSTOCK (Slow-Moving — bagus untuk analisis AI)
  ('SKU-HW-001', 'HerbaWarm Bajigur Tradisional 5 Sachet',     'HerbaWarm', 'Minuman Herbal',        490,  70, 18500.00),
  ('SKU-HW-002', 'HerbaWarm Bandrek Jahe Merah 5 Sachet',      'HerbaWarm', 'Minuman Herbal',        430,  65, 19000.00)
ON CONFLICT (sku) DO UPDATE SET
  name          = EXCLUDED.name,
  brand         = EXCLUDED.brand,
  category      = EXCLUDED.category,
  stock_qty     = EXCLUDED.stock_qty,
  reorder_point = EXCLUDED.reorder_point,
  unit_price    = EXCLUDED.unit_price;

-- ----------------------------------------------------------------------------
-- 2. SEED PENJUALAN 30 HARI TERAKHIR MENGGUNAKAN generate_series() POSTGRESQL
-- ----------------------------------------------------------------------------
-- Keunggulan PostgreSQL: kita tidak perlu menulis 360 baris INSERT manual.
-- generate_series() menghasilkan deret tanggal otomatis, lalu dikombinasikan
-- dengan pola permintaan (fast/medium/slow-moving) & kenaikan akhir pekan.
WITH product_demand_profile AS (
  SELECT
    p.id AS product_id,
    p.sku,
    p.unit_price,
    CASE p.sku
      -- Fast-moving (rata-rata 20–38 unit/hari)
      WHEN 'SKU-CF-001' THEN 34
      WHEN 'SKU-VS-001' THEN 24
      WHEN 'SKU-CP-001' THEN 18
      WHEN 'SKU-CF-002' THEN 22
      -- Medium-moving (rata-rata 10–17 unit/hari)
      WHEN 'SKU-KL-001' THEN 16
      WHEN 'SKU-VS-002' THEN 14
      WHEN 'SKU-CP-002' THEN 13
      WHEN 'SKU-PF-001' THEN 11
      WHEN 'SKU-VS-003' THEN 10
      WHEN 'SKU-PF-002' THEN 9
      -- Slow-moving (rata-rata 2–5 unit/hari)
      WHEN 'SKU-HW-001' THEN 4
      WHEN 'SKU-HW-002' THEN 3
      ELSE 8
    END AS base_daily_qty
  FROM public.products p
),
date_series AS (
  SELECT gs::DATE AS sale_date
  FROM generate_series(CURRENT_DATE - INTERVAL '29 days', CURRENT_DATE, INTERVAL '1 day') AS gs
),
generated_sales AS (
  SELECT
    pdp.product_id,
    pdp.sku,
    ds.sale_date,
    -- Variasi deterministik (reproducible) + lonjakan +25% saat akhir pekan (Sabtu/Minggu)
    GREATEST(
      0,
      ROUND(
        (
          pdp.base_daily_qty
          * CASE WHEN EXTRACT(ISODOW FROM ds.sale_date) IN (6, 7) THEN 1.25 ELSE 1.0 END
        )
        + ((abs(hashtext(pdp.sku || ds.sale_date::TEXT)) % 9) - 4)
      )::INTEGER
    ) AS qty_sold,
    pdp.unit_price
  FROM product_demand_profile pdp
  CROSS JOIN date_series ds
  -- Sengaja menyisakan beberapa hari tanpa transaksi pada produk slow-moving
  -- agar nanti di Fase 4 kita bisa mendemonstrasikan query generate_series()
  -- untuk menutup hari yang kosong pada grafik harian.
  WHERE NOT (
    pdp.sku IN ('SKU-HW-001', 'SKU-HW-002')
    AND (abs(hashtext(pdp.sku || ds.sale_date::TEXT)) % 4 = 0)
  )
)
INSERT INTO public.sales (product_id, sale_date, qty_sold, revenue)
SELECT
  product_id,
  sale_date,
  qty_sold,
  ROUND(qty_sold * unit_price, 2) AS revenue
FROM generated_sales
WHERE qty_sold > 0
ON CONFLICT (product_id, sale_date) DO UPDATE SET
  qty_sold = EXCLUDED.qty_sold,
  revenue  = EXCLUDED.revenue;

-- ----------------------------------------------------------------------------
-- 3. SEED 1 CONTOH AI INSIGHT AWAL (Agar panel AI langsung terisi saat demo)
-- ----------------------------------------------------------------------------
INSERT INTO public.ai_insights (generated_by, period_days, summary_json)
SELECT
  NULL,
  30,
  '{
    "executive_summary": "Permintaan produk minuman vitamin dan pemanis rendah kalori meningkat signifikan dalam 30 hari terakhir. Tiga SKU utama saat ini berada pada status stok kritis dan membutuhkan restock segera dalam 2–3 hari ke depan.",
    "priority_restock": [
      {
        "sku": "SKU-VS-001",
        "product_name": "VitaSlim Classic Sweetener 50 Sachet",
        "risk_level": "high",
        "reason": "Stok tersisa 45 unit dengan rata-rata penjualan ~24 unit/hari (estimasi habis < 2 hari)."
      },
      {
        "sku": "SKU-CF-001",
        "product_name": "C-Fresh Jeruk Peras Vit C 10 Sachet",
        "risk_level": "high",
        "reason": "SKU paling cepat terjual (~34 unit/hari), stok 80 unit berisiko stockout akhir pekan ini."
      },
      {
        "sku": "SKU-CP-001",
        "product_name": "CalciPro Active Cokelat 500g",
        "risk_level": "high",
        "reason": "Stok 38 unit jauh di bawah reorder point (110 unit) dengan estimasi sisa ~2 hari."
      }
    ],
    "overstock_alerts": [
      {
        "sku": "SKU-HW-001",
        "product_name": "HerbaWarm Bajigur Tradisional 5 Sachet",
        "suggestion": "Stok 490 unit dengan perputaran lambat. Pertimbangkan bundling promo bersama SKU fast-moving untuk menekan risiko kedaluwarsa."
      }
    ],
    "action_items": [
      "Terbitkan Purchase Order (PO) darurat untuk SKU-VS-001, SKU-CF-001, dan SKU-CP-001 hari ini.",
      "Pantau SKU-KL-001 dan SKU-PF-001 yang mulai memasuki zona menipis menjelang lonjakan permintaan akhir pekan.",
      "Evaluasi program promosi bundling untuk lini HerbaWarm guna mempercepat perputaran stok gudang."
    ]
  }'::JSONB
WHERE NOT EXISTS (SELECT 1 FROM public.ai_insights);
