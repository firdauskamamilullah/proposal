import { createClient } from "@supabase/supabase-js";
import { ambilKonfigurasiSupabase } from "./env";

/**
 * Klien Supabase khusus server menggunakan SUPABASE_SERVICE_ROLE_KEY
 * untuk mengelola akun Auth pengguna (hanya boleh dipakai oleh admin di server).
 */
export function buatKlienSupabaseAdmin() {
  if (typeof window !== "undefined") {
    throw new Error("Klien admin Supabase tidak boleh dijalankan di browser.");
  }

  const { url } = ambilKonfigurasiSupabase();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (
    !serviceRoleKey ||
    serviceRoleKey.includes("isi-service-role-key-di-sini")
  ) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local untuk membuat akun Supabase Auth.",
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
