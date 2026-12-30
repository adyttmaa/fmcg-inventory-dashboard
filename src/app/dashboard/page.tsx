import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/app/login/actions";
import type { Product } from "@/types/database";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-200" />
            <div className="space-y-1.5">
              <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
          <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
        <div className="h-80 animate-pulse rounded-xl bg-white border border-slate-200" />
      </main>
    </div>
  );
}

async function DashboardContent() {
  // Memberi tahu Next.js 16 (Cache Components) bahwa komponen ini selalu
  // dirender dinamis pada saat request (bukan prerender statis saat build),
  // sehingga pembacaan cookie sesi & Date.now() internal di SDK Supabase aman.
  await connection();

  const currentUser = await getCurrentUserProfile();

  if (!currentUser) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("*")
    .order("stock_qty", { ascending: true })
    .returns<Product[]>();

  const isAdmin = currentUser.role === "admin";
  const productList = products ?? [];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              FI
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                FMCG Inventory &amp; Demand
              </h1>
              <p className="text-xs text-slate-500">
                Fase 3 — Verifikasi Autentikasi &amp; RBAC
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-center justify-end gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {currentUser.fullName}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isAdmin
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {isAdmin ? "Admin" : "Viewer"}
                </span>
              </div>
              <p className="text-xs text-slate-500">{currentUser.email}</p>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {/* Status RBAC Banner */}
        <section
          className={`rounded-xl border p-5 ${
            isAdmin
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-sky-200 bg-sky-50 text-sky-900"
          }`}
        >
          <h2 className="text-sm font-semibold">
            {isAdmin
              ? "Mode Admin Operasional Aktif (Full Access)"
              : "Mode Viewer / Manager Aktif (Read-Only)"}
          </h2>
          <p className="mt-1 text-sm opacity-90">
            {isAdmin
              ? "Kamu memiliki izin penuh untuk CRUD produk, import CSV penjualan, dan generate AI Insight pada fase berikutnya."
              : "Kamu dapat melihat seluruh data dashboard, grafik prediksi, dan AI Insight, tetapi tidak dapat mengubah data atau memanggil Gemini API."}
          </p>
        </section>

        {/* Verifikasi Koneksi PostgreSQL + RLS */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Verifikasi Data PostgreSQL (RLS Authenticated)
              </h2>
              <p className="text-xs text-slate-500">
                Berhasil membaca {productList.length} SKU dari tabel{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                  public.products
                </code>{" "}
                setelah login.
              </p>
            </div>
          </div>

          {productsError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">Gagal membaca tabel products:</p>
              <p className="mt-1 font-mono text-xs">{productsError.message}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Produk</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Stok</th>
                    <th className="px-4 py-3 text-right">Reorder Point</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productList.map((product) => {
                    const status =
                      product.stock_qty <= product.reorder_point * 0.5
                        ? { label: "Kritis", cls: "bg-red-100 text-red-700" }
                        : product.stock_qty <= product.reorder_point
                        ? { label: "Menipis", cls: "bg-amber-100 text-amber-800" }
                        : { label: "Aman", cls: "bg-emerald-100 text-emerald-700" };

                    return (
                      <tr key={product.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {product.sku}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {product.name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {product.category}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900">
                          {product.stock_qty}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {product.reorder_point}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}
                          >
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
