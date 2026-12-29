import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client untuk Client Components ("use client") yang berjalan di browser.
 * Menggunakan NEXT_PUBLIC_* env vars yang aman diekspos karena dilindungi RLS di PostgreSQL.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
