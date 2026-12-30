import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

/**
 * Helper sisi server untuk mengambil identitas user + role dari `public.profiles`.
 * Padanan `Auth::user()` di Laravel.
 */
export async function getCurrentUserProfile(): Promise<AuthenticatedUser | null> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .eq("id", user.id)
    .single<Profile>();

  const fallbackName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Pengguna";

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name || fallbackName,
    role: profile?.role ?? "viewer",
  };
}
