-- ============================================================================
-- 001_initial_schema.sql
-- Skema Database PostgreSQL (Supabase) untuk FMCG Inventory & Demand Dashboard
-- Acuan: PRD.md Bagian 7
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABEL PROFILES (Ekstensi dari auth.users bawaan Supabase)
-- ----------------------------------------------------------------------------
-- Di Laravel biasanya ada 1 tabel `users`. Di Supabase, data login (email &
-- password) dikelola aman di schema `auth.users`, sedangkan data tambahan
-- seperti nama lengkap & role kita simpan di `public.profiles`.
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. TABEL PRODUCTS (Master SKU & Stok Gudang)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  reorder_point INTEGER NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indeks untuk mempercepat filter kategori dan brand di dashboard
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products (brand);

-- ----------------------------------------------------------------------------
-- 3. TABEL SALES (Riwayat Penjualan Harian per SKU)
-- ----------------------------------------------------------------------------
-- Constraint UNIQUE (product_id, sale_date) memungkinkan fitur Import CSV
-- menggunakan UPSERT (INSERT ... ON CONFLICT DO UPDATE) agar upload ulang
-- tidak membuat data penjualan ganda.
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sale_date DATE NOT NULL,
  qty_sold INTEGER NOT NULL CHECK (qty_sold >= 0),
  revenue NUMERIC(14, 2) NOT NULL CHECK (revenue >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_sales_product_date UNIQUE (product_id, sale_date)
);

-- Indeks tanggal untuk mempercepat query grafik tren 7/30 hari
CREATE INDEX IF NOT EXISTS idx_sales_sale_date ON public.sales (sale_date DESC);

-- ----------------------------------------------------------------------------
-- 4. TABEL AI_INSIGHTS (Cache Hasil Analisis Gemini API dalam JSONB)
-- ----------------------------------------------------------------------------
-- Kolom `summary_json` bertipe JSONB (format biner PostgreSQL) sehingga
-- struktur output AI tersimpan rapi dan dapat di-index dengan GIN.
CREATE TABLE IF NOT EXISTS public.ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  summary_json JSONB NOT NULL,
  period_days INTEGER NOT NULL DEFAULT 30 CHECK (period_days > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_insights_created_at ON public.ai_insights (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_insights_summary_gin ON public.ai_insights USING GIN (summary_json);

-- ----------------------------------------------------------------------------
-- 5. TRIGGER OTOMATIS
-- ----------------------------------------------------------------------------

-- 5A. Otomatis perbarui `updated_at` setiap kali baris `products` di-update
-- (Di Laravel ini biasanya diurus otomatis oleh Eloquent timestamps)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5B. Otomatis buat baris di `public.profiles` setiap ada user baru di `auth.users`
-- Demi keamanan, semua pendaftar baru selalu mendapat role default 'viewer'.
-- Promosi ke 'admin' dilakukan secara eksplisit lewat SQL Editor Supabase.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    'viewer'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) & HELPER RBAC
-- ----------------------------------------------------------------------------

-- Helper function untuk mengecek apakah user yang sedang login adalah 'admin'.
-- Menggunakan SECURITY DEFINER agar query ke `profiles` tidak memicu
-- infinite recursion pada policy tabel `profiles` itu sendiri.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Aktifkan RLS pada semua tabel (default: semua akses ditolak sampai policy dibuat)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;

-- Beri izin dasar (GRANT) ke role `authenticated` agar tetap bekerja meskipun
-- opsi "Grant API access to new tables automatically" tidak dicentang di Supabase.
-- Hak baca/tulis spesifik tetap dibatasi oleh RLS policies di bawah.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.products,
  public.sales,
  public.ai_insights
TO authenticated;

-- Policies: PROFILES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_admin_only" ON public.profiles;
CREATE POLICY "profiles_update_admin_only"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Policies: PRODUCTS (Semua user login boleh baca; hanya Admin boleh tulis)
DROP POLICY IF EXISTS "products_select_authenticated" ON public.products;
CREATE POLICY "products_select_authenticated"
  ON public.products
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "products_insert_admin_only" ON public.products;
CREATE POLICY "products_insert_admin_only"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_update_admin_only" ON public.products;
CREATE POLICY "products_update_admin_only"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_delete_admin_only" ON public.products;
CREATE POLICY "products_delete_admin_only"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Policies: SALES (Semua user login boleh baca; hanya Admin boleh tulis/import)
DROP POLICY IF EXISTS "sales_select_authenticated" ON public.sales;
CREATE POLICY "sales_select_authenticated"
  ON public.sales
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "sales_insert_admin_only" ON public.sales;
CREATE POLICY "sales_insert_admin_only"
  ON public.sales
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sales_update_admin_only" ON public.sales;
CREATE POLICY "sales_update_admin_only"
  ON public.sales
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sales_delete_admin_only" ON public.sales;
CREATE POLICY "sales_delete_admin_only"
  ON public.sales
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Policies: AI_INSIGHTS (Semua user login boleh baca; hanya Admin boleh generate/hapus)
DROP POLICY IF EXISTS "ai_insights_select_authenticated" ON public.ai_insights;
CREATE POLICY "ai_insights_select_authenticated"
  ON public.ai_insights
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "ai_insights_insert_admin_only" ON public.ai_insights;
CREATE POLICY "ai_insights_insert_admin_only"
  ON public.ai_insights
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ai_insights_delete_admin_only" ON public.ai_insights;
CREATE POLICY "ai_insights_delete_admin_only"
  ON public.ai_insights
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- CATATAN PROMOSI ADMIN (Jalankan manual setelah membuat akun di Supabase Auth):
--
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@contoh.com');
-- ============================================================================
