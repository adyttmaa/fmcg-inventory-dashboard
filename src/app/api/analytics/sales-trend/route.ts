import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDailySalesTrend } from "@/lib/analytics";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Route Handler untuk memfilter grafik tren penjualan harian (7/30 hari & per SKU).
 * Padanan `Route::get('/api/analytics/sales-trend', ...)` di Laravel.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const rawDays = Number(searchParams.get("days") ?? "30");
  const days = rawDays === 7 ? 7 : 30;

  const rawProductId = searchParams.get("productId");
  const productId =
    rawProductId && rawProductId !== "all" ? rawProductId : null;

  if (productId && !UUID_REGEX.test(productId)) {
    return NextResponse.json(
      { error: "Parameter productId tidak valid." },
      { status: 400 }
    );
  }

  const { data, error } = await getDailySalesTrend(days, productId);

  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  return NextResponse.json({ data });
}
