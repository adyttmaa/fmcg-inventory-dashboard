import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:grid-cols-2">
      {/* Left Brand Panel (Desktop) */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-[var(--border-subtle)] bg-gradient-to-br from-emerald-950 via-slate-950 to-[#0b0e14] p-12 text-slate-100 lg:flex">
        <div className="pointer-events-none absolute -left-16 top-1/3 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/30">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M4 17L9 12L13 15L20 7"
                stroke="#34d399"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15 7H20V12"
                stroke="#34d399"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">
              NutriStock
            </p>
            <p className="text-[11px] text-slate-400">
              FMCG Inventory &amp; Demand
            </p>
          </div>
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Kontrol stok gudang dan prediksi permintaan dalam satu tampilan.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Dirancang untuk tim operasional produk kesehatan dan nutrisi agar
            mencegah kehabisan stok maupun penumpukan barang mendekati masa
            kedaluwarsa.
          </p>

          <ul className="space-y-3 border-t border-white/10 pt-6 text-xs text-slate-300">
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Pemantauan ketahanan stok harian (Days of Stock) per SKU
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Analisis tren penjualan &amp; Moving Average 7 hari
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Rekomendasi restock otomatis berbasis AI untuk pengambilan
              keputusan cepat
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          FMCG Operational Analytics Platform
        </p>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex items-center justify-center bg-[var(--bg-surface)] px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Mobile Brand Mark */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600/15 ring-1 ring-emerald-500/30">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M4 17L9 12L13 15L20 7"
                  stroke="#10b981"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15 7H20V12"
                  stroke="#10b981"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              NutriStock
            </span>
          </div>

          <div className="mb-7">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              Masuk ke akun kamu
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Gunakan email dan password operasional yang terdaftar.
            </p>
          </div>

          <LoginForm />

          <div className="mt-7 border-t border-[var(--border-subtle)] pt-5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)]">
              Tingkat akses pengguna:
            </p>
            <p className="mt-1">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Admin
              </span>{" "}
              dapat mengelola SKU, mengimpor penjualan CSV, dan memperbarui
              analisis AI.{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                Viewer
              </span>{" "}
              memiliki akses baca penuh ke dashboard dan laporan.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
