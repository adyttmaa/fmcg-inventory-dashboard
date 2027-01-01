import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-2">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden flex-col justify-between bg-zinc-950 p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 ring-1 ring-white/10">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M4 17L9 12L13 15L20 7"
                stroke="#34d399"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15 7H20V12"
                stroke="#34d399"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">NutriStock</p>
            <p className="text-[11px] text-zinc-400">
              FMCG Inventory &amp; Demand
            </p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Kontrol stok gudang dan prediksi permintaan dalam satu tampilan.
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400">
            Dirancang untuk tim operasional produk kesehatan dan nutrisi agar
            mencegah kehabisan stok maupun penumpukan barang mendekati masa
            kedaluwarsa.
          </p>

          <ul className="space-y-2.5 border-t border-white/10 pt-6 text-xs text-zinc-300">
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

        <p className="text-xs text-zinc-500">
          FMCG Operational Analytics Platform
        </p>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Mobile Brand Mark */}
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  d="M4 17L9 12L13 15L20 7"
                  stroke="#34d399"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15 7H20V12"
                  stroke="#34d399"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-tight text-zinc-950">
              NutriStock
            </span>
          </div>

          <div className="mb-7">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-950">
              Masuk ke akun kamu
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Gunakan email dan password operasional yang terdaftar.
            </p>
          </div>

          <LoginForm />

          <div className="mt-7 border-t border-zinc-100 pt-5 text-[11px] leading-relaxed text-zinc-500">
            <p className="font-medium text-zinc-700">Tingkat akses pengguna:</p>
            <p className="mt-1">
              <span className="font-medium text-zinc-900">Admin</span> dapat
              mengelola SKU, mengimpor penjualan CSV, dan memperbarui analisis
              AI. <span className="font-medium text-zinc-900">Viewer</span>{" "}
              memiliki akses baca penuh ke dashboard dan laporan.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
