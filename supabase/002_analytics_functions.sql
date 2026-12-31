-- ============================================================================
-- 002_analytics_functions.sql
-- Fungsi SQL Analitik PostgreSQL untuk Fase 4 (Dashboard & Prediksi Demand)
-- Acuan: PRD.md Bagian 5.1 & 5.4
-- Jalankan di Supabase SQL Editor SETELAH 001_initial_schema.sql & seed.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. FUNGSI: get_daily_sales_trend
-- ----------------------------------------------------------------------------
-- Menghasilkan deret penjualan harian lengkap (tanpa hari bolong) menggunakan
-- `generate_series()` + garis 7-Day Moving Average menggunakan Window Function.
--
-- Parameter:
--   p_days       : jumlah hari yang ditampilkan (default 30, dibatasi 1..365)
--   p_product_id : UUID produk spesifik, atau NULL untuk total semua SKU
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_daily_sales_trend(
  p_days INTEGER DEFAULT 30,
  p_product_id UUID DEFAULT NULL
)
RETURNS TABLE (
  sale_date DATE,
  qty_sold INTEGER,
  revenue NUMERIC(14, 2),
  moving_avg_7d NUMERIC(10, 2)
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH params AS (
    SELECT GREATEST(1, LEAST(COALESCE(p_days, 30), 365)) AS window_days
  ),
  -- Buat deret tanggal 6 hari lebih awal agar 7-Day Moving Average akurat
  -- sejak hari pertama yang ditampilkan pada grafik.
  date_series AS (
    SELECT gs::DATE AS d_date
    FROM params,
         generate_series(
           CURRENT_DATE - ((params.window_days + 5) * INTERVAL '1 day'),
           CURRENT_DATE,
           INTERVAL '1 day'
         ) AS gs
  ),
  daily_agg AS (
    SELECT
      ds.d_date,
      COALESCE(SUM(s.qty_sold), 0)::INTEGER AS d_qty,
      COALESCE(SUM(s.revenue), 0)::NUMERIC(14, 2) AS d_rev
    FROM date_series ds
    LEFT JOIN public.sales s
      ON s.sale_date = ds.d_date
     AND (p_product_id IS NULL OR s.product_id = p_product_id)
    GROUP BY ds.d_date
  ),
  with_moving_avg AS (
    SELECT
      da.d_date,
      da.d_qty,
      da.d_rev,
      ROUND(
        AVG(da.d_qty::NUMERIC) OVER (
          ORDER BY da.d_date
          ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
        ),
        2
      )::NUMERIC(10, 2) AS d_ma7
    FROM daily_agg da
  )
  SELECT
    w.d_date AS sale_date,
    w.d_qty  AS qty_sold,
    w.d_rev  AS revenue,
    w.d_ma7  AS moving_avg_7d
  FROM with_moving_avg w, params
  WHERE w.d_date >= CURRENT_DATE - ((params.window_days - 1) * INTERVAL '1 day')
  ORDER BY w.d_date ASC;
$$;

-- ----------------------------------------------------------------------------
-- 2. FUNGSI: get_inventory_metrics
-- ----------------------------------------------------------------------------
-- Menghitung metrik inventaris & prediksi demand per SKU langsung di PostgreSQL:
--   - total_sold_7d & total_sold_30d
--   - avg_daily_sales_7d  = total_sold_7d / 7.0  (bukan AVG baris, agar hari
--                           tanpa transaksi tetap dihitung sebagai 0)
--   - avg_daily_sales_30d = total_sold_30d / 30.0
--   - days_of_stock       = stock_qty / rata-rata penjualan harian
--   - stock_status        = 'kritis' | 'menipis' | 'aman'
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_inventory_metrics()
RETURNS TABLE (
  id UUID,
  sku TEXT,
  name TEXT,
  brand TEXT,
  category TEXT,
  stock_qty INTEGER,
  reorder_point INTEGER,
  unit_price NUMERIC(12, 2),
  total_sold_7d INTEGER,
  total_sold_30d INTEGER,
  revenue_30d NUMERIC(14, 2),
  avg_daily_sales_7d NUMERIC(10, 2),
  avg_daily_sales_30d NUMERIC(10, 2),
  days_of_stock NUMERIC(10, 1),
  stock_status TEXT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH sales_agg AS (
    SELECT
      s.product_id,
      COALESCE(SUM(s.qty_sold) FILTER (WHERE s.sale_date >= CURRENT_DATE - 6), 0)::INTEGER AS sold_7d,
      COALESCE(SUM(s.qty_sold) FILTER (WHERE s.sale_date >= CURRENT_DATE - 29), 0)::INTEGER AS sold_30d,
      COALESCE(SUM(s.revenue)  FILTER (WHERE s.sale_date >= CURRENT_DATE - 29), 0)::NUMERIC(14, 2) AS rev_30d
    FROM public.sales s
    WHERE s.sale_date >= CURRENT_DATE - 29
    GROUP BY s.product_id
  ),
  computed AS (
    SELECT
      p.id,
      p.sku,
      p.name,
      p.brand,
      p.category,
      p.stock_qty,
      p.reorder_point,
      p.unit_price,
      COALESCE(sa.sold_7d, 0) AS total_sold_7d,
      COALESCE(sa.sold_30d, 0) AS total_sold_30d,
      COALESCE(sa.rev_30d, 0)::NUMERIC(14, 2) AS revenue_30d,
      ROUND(COALESCE(sa.sold_7d, 0)::NUMERIC / 7.0, 2)::NUMERIC(10, 2) AS avg_7d,
      ROUND(COALESCE(sa.sold_30d, 0)::NUMERIC / 30.0, 2)::NUMERIC(10, 2) AS avg_30d
    FROM public.products p
    LEFT JOIN sales_agg sa ON sa.product_id = p.id
  )
  SELECT
    c.id,
    c.sku,
    c.name,
    c.brand,
    c.category,
    c.stock_qty,
    c.reorder_point,
    c.unit_price,
    c.total_sold_7d,
    c.total_sold_30d,
    c.revenue_30d,
    c.avg_7d  AS avg_daily_sales_7d,
    c.avg_30d AS avg_daily_sales_30d,
    CASE
      WHEN c.avg_7d > 0 THEN ROUND(c.stock_qty::NUMERIC / c.avg_7d, 1)
      WHEN c.avg_30d > 0 THEN ROUND(c.stock_qty::NUMERIC / c.avg_30d, 1)
      ELSE NULL
    END AS days_of_stock,
    CASE
      WHEN c.stock_qty <= (c.reorder_point * 0.5) THEN 'kritis'
      WHEN c.stock_qty <= c.reorder_point THEN 'menipis'
      ELSE 'aman'
    END AS stock_status
  FROM computed c
  ORDER BY
    CASE
      WHEN c.stock_qty <= (c.reorder_point * 0.5) THEN 1
      WHEN c.stock_qty <= c.reorder_point THEN 2
      ELSE 3
    END ASC,
    days_of_stock ASC NULLS LAST;
$$;

-- ----------------------------------------------------------------------------
-- 3. HAK EKSEKUSI FUNGSI (Hanya user yang sudah login / authenticated)
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.get_daily_sales_trend(INTEGER, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_inventory_metrics() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_daily_sales_trend(INTEGER, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_inventory_metrics() TO authenticated;
