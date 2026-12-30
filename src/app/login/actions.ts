"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface LoginActionState {
  error: string | null;
}

/**
 * Server Action untuk login (padanan AuthController@login di Laravel).
 * Berjalan 100% di sisi server dan menyetel HttpOnly session cookie secara otomatis.
 */
export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email dan password wajib diisi." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return {
      error: "Email atau password tidak sesuai. Pastikan akun sudah dibuat di Supabase Auth.",
    };
  }

  redirect("/dashboard");
}

/**
 * Server Action untuk logout (padanan AuthController@logout di Laravel).
 */
export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
