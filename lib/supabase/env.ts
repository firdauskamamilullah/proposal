/**
 * Validasi variabel lingkungan publik Supabase.
 * Kunci service-role TIDAK PERNAH dimasukkan ke berkas yang bisa dibaca browser.
 */

const URL_PLACEHOLDER = "kode-proyek-anda.supabase.co";
const KEY_PLACEHOLDER = "isi-anon-key-supabase-di-sini";

export function apakahSupabaseTerkonfigurasi(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) return false;
  if (url.includes(URL_PLACEHOLDER) || anonKey.includes(KEY_PLACEHOLDER)) {
    return false;
  }
  return true;
}

export function ambilKonfigurasiSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new Error(
      "Konfigurasi Supabase belum lengkap. Salin .env.example menjadi .env.local lalu isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  return { url, anonKey };
}
