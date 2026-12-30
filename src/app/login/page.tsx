import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-lg font-bold text-white shadow-sm">
            FI
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            FMCG Inventory &amp; Demand
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Masuk untuk memantau stok gudang, tren penjualan, dan AI Insight.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <LoginForm />

          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-700">Hak Akses Sistem (RBAC):</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>
                <span className="font-medium text-emerald-700">Admin Operasional:</span>{" "}
                CRUD produk, import CSV, &amp; generate AI Insight.
              </li>
              <li>
                <span className="font-medium text-slate-800">Viewer / Manager:</span>{" "}
                Read-only dashboard, grafik prediksi, &amp; baca AI Insight.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
