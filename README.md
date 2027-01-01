# NutriStock — FMCG Inventory & Demand Dashboard

Dashboard operasional *full-stack* untuk memantau stok gudang produk FMCG (*Fast-Moving Consumer Goods*) kesehatan & nutrisi, memprediksi kebutuhan *restock* dengan *Moving Average*, serta menghasilkan rekomendasi operasional terstruktur menggunakan **Google Gemini AI**.

> **Live Demo:** [https://fmcg-inventory-dashboard-psi.vercel.app](https://fmcg-inventory-dashboard-psi.vercel.app)  
> **Akun Demo (Read-Only Viewer):**  
> - Email: `viewer@fmcg.local` *(atau sesuaikan dengan akun demo Anda)*  
> - Password: `[Isi password akun Viewer di sini jika ingin dipublikasikan untuk demo]`

---

## Latar Belakang & Masalah

Pada bisnis FMCG makanan dan minuman bernutrisi, perputaran stok berlangsung cepat. Pemantauan manual lewat banyak *spreadsheet* terpisah memicu dua risiko operasional utama:
- **Stockout (kehabisan stok):** produk *fast-moving* kosong sehingga kehilangan potensi penjualan.
- **Overstock (kelebihan stok):** produk *slow-moving* menumpuk di gudang dan berisiko mendekati masa kedaluwarsa (*expired*).

**NutriStock** menyatukan data inventaris, tren penjualan harian, estimasi ketahanan stok (*Days of Stock*), dan ringkasan AI dalam satu tampilan operasional.

---

## Fitur Utama

1. **Ringkasan KPI & Pemantauan Ketahanan Stok**
   - Total SKU aktif, total unit & valuasi stok gudang, jumlah produk kritis/menipis, dan penjualan 7 hari terakhir.
   - Perhitungan otomatis **Days of Stock** (`stok saat ini ÷ rata-rata penjualan harian 7 hari`) untuk memprioritaskan *restock* dan mendeteksi produk *slow-moving*.
2. **Visualisasi Analitik Interaktif (Recharts + PostgreSQL RPC)**
   - **Tren Penjualan Harian & 7-Day Moving Average:** mendukung filter periode (7/30 hari) dan filter per SKU. Menggunakan `generate_series()` dan *Window Function* PostgreSQL sehingga hari tanpa transaksi otomatis terisi `0` tanpa memutus grafik.
   - **Stok Saat Ini vs Reorder Point:** menyorot 8 SKU dengan rasio stok paling kritis.
   - **Fast-Moving vs Slow-Moving:** membandingkan 5 produk terlaris dan 3 produk dengan perputaran paling lambat selama 30 hari terakhir.
3. **Manajemen Produk (CRUD) & Import CSV Anti-Duplikat**
   - Tambah, edit, dan hapus SKU dengan validasi berlapis (UI, Server Action, dan constraint `CHECK >= 0` / `UNIQUE` di PostgreSQL).
   - **Import CSV Penjualan Harian:** mendukung pemisah koma (`,`) dan titik koma (`;`), pembersihan UTF-8 BOM, auto-deteksi format tanggal simpan ulang Excel (`M/D/YYYY` & `D/M/YYYY`) → `YYYY-MM-DD`, serta mekanisme **Upsert (`ON CONFLICT (product_id, sale_date) DO UPDATE`)** agar upload ulang tidak menggandakan data.
4. **AI Operational Insight (Google Gemini API + Cache `JSONB`)**
   - Menganalisis metrik aktual dari PostgreSQL menggunakan *structured JSON output* (`responseSchema`) untuk menghasilkan ringkasan eksekutif, daftar prioritas *restock*, peringatan *overstock*, dan langkah tindak lanjut.
   - Hasil analisis disimpan di kolom **`JSONB`** PostgreSQL (`public.ai_insights`) agar akun **Viewer** dapat membacanya secara instan tanpa memanggil API AI berulang kali.
5. **Autentikasi & Otorisasi Berlapis (RBAC + RLS)**
   - **Admin Operasional:** akses penuh (CRUD SKU, Import CSV, perbarui analisis AI).
   - **Viewer / Manager:** akses baca penuh (*read-only*) ke dashboard, grafik, dan laporan AI.
   - Proteksi 3 lapis: Next.js 16 `proxy.ts`, verifikasi role di Server Actions, dan **Row Level Security (RLS)** di PostgreSQL.

---

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| **Framework** | Next.js 16 (App Router, Server Actions, Cache Components / PPR) |
| **Bahasa & Styling** | TypeScript, Tailwind CSS v4, Lucide Icons |
| **Visualisasi Data** | Recharts |
| **Database & Auth** | Supabase (PostgreSQL, Auth, Row Level Security, RPC Functions) |
| **AI Integration** | Google Gemini REST API (`gemini-3.5-flash-lite`, Structured JSON Output) |
| **Deployment** | Vercel |

---

## Struktur Folder Utama

```text
fmcg-dashboard/
├── supabase/
│   ├── 001_initial_schema.sql      # Tabel, constraint, trigger, GRANT, & RLS policies
│   ├── 002_analytics_functions.sql # PostgreSQL RPC (generate_series & Moving Average)
│   └── seed.sql                    # 12 SKU FMCG + 30 hari penjualan + contoh AI Insight
├── src/
│   ├── proxy.ts                    # Next.js 16 route protection & refresh sesi cookie
│   ├── app/
│   │   ├── login/                  # Halaman login & Server Actions autentikasi
│   │   ├── dashboard/              # Halaman dashboard (PPR) & Server Actions CRUD/CSV/AI
│   │   └── api/analytics/          # Route Handler filter tren penjualan harian
│   ├── components/dashboard/       # App Shell, KPI, AI Panel, Charts, Table, & Modals
│   ├── lib/                        # Supabase client/server, analytics, CSV parser, Gemini API
│   └── types/                      # Definisi tipe TypeScript database & analitik
└── .env.example                    # Template variabel environment
```

---

## Menjalankan Proyek Secara Lokal

### 1. Prasyarat
- Node.js 20+ dan npm
- Akun gratis [Supabase](https://supabase.com)
- API Key gratis dari [Google AI Studio](https://aistudio.google.com/apikey)

### 2. Clone & Install Dependencies
```bash
git clone https://github.com/adyttmaa/fmcg-inventory-dashboard.git
cd fmcg-inventory-dashboard
npm install
```

### 3. Setup Database Supabase
Buka **SQL Editor** di proyek Supabase Anda, lalu jalankan file berikut secara berurutan:
1. `supabase/001_initial_schema.sql`
2. `supabase/seed.sql`
3. `supabase/002_analytics_functions.sql`

Buat akun uji di **Authentication → Users** (centang *Auto Confirm User*), lalu promosikan akun Admin lewat SQL Editor:
```sql
UPDATE public.profiles
SET role = 'admin', full_name = 'Admin Operasional'
WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@contoh.com');
```

### 4. Konfigurasi Environment Variables
Salin `.env.example` menjadi `.env.local`, lalu isi kredensial Anda:
```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

> Catatan: `GEMINI_API_KEY` tidak menggunakan awalan `NEXT_PUBLIC_` sehingga hanya diakses di sisi server dan tidak pernah diekspos ke browser. Anda juga dapat menambahkan `GEMINI_MODEL` opsional jika ingin mengganti model default (`gemini-3.5-flash-lite`).

### 5. Jalankan Development Server
```bash
npm run dev
```
Buka `http://localhost:3000` di browser.

---

## Deployment (Vercel)

1. Import repository ini di [Vercel](https://vercel.com/new).
2. Tambahkan seluruh variabel pada `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`) di menu **Settings → Environment Variables**.
3. Klik **Deploy** — setiap `git push` ke branch `main` akan memicu *production build* secara otomatis.
