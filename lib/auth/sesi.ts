import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  cariAkunDemoDenganEmail,
  NAMA_COOKIE_DEMO,
  type SesiPengguna,
} from "@/lib/auth/skema";
import { bacaPreviewDatabase } from "@/lib/data/preview-store";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type { PeranAnggota } from "@/lib/types/database";

/**
 * Mengambil sesi pengguna aktif di server.
 * Jika Supabase belum dikonfigurasi pada lingkungan non-produksi, membaca sesi demo/pratinjau lokal.
 */
export async function ambilSesiPengguna(): Promise<SesiPengguna | null> {
  if (!apakahSupabaseTerkonfigurasi()) {
    if (process.env.NODE_ENV === "production") {
      return null;
    }
    const cookieStore = await cookies();
    const emailDemo = cookieStore.get(NAMA_COOKIE_DEMO)?.value;
    if (!emailDemo) return null;

    const normal = emailDemo.trim().toLowerCase();
    const db = bacaPreviewDatabase();
    const anggota = db.anggota.find(
      (a) => a.email.trim().toLowerCase() === normal,
    );
    if (anggota) {
      if (!anggota.aktif) return null;
      const departemenNama = anggota.departemen_id
        ? (db.departemen.find((d) => d.id === anggota.departemen_id)?.nama ?? null)
        : anggota.peran === "bph"
          ? "Badan Pengurus Harian"
          : anggota.peran === "admin"
            ? "Administrator"
            : null;
      return {
        anggotaId: anggota.id,
        authUserId: anggota.auth_user_id,
        nama: anggota.nama,
        email: anggota.email,
        peran: anggota.peran,
        departemenId: anggota.departemen_id,
        departemenNama,
        modeDemo: true,
      };
    }

    return cariAkunDemoDenganEmail(emailDemo);
  }

  const supabase = await buatKlienSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: anggota } = await supabase
    .from("anggota")
    .select("id, nama, email, peran, departemen_id, aktif, departemen:departemen_id(nama)")
    .eq("auth_user_id", user.id)
    .eq("aktif", true)
    .maybeSingle();

  if (!anggota) return null;

  const relasiDepartemen = anggota.departemen as unknown as
    | { nama: string }
    | { nama: string }[]
    | null;
  const departemenNama = Array.isArray(relasiDepartemen)
    ? (relasiDepartemen[0]?.nama ?? null)
    : (relasiDepartemen?.nama ?? null);

  return {
    anggotaId: anggota.id,
    authUserId: user.id,
    nama: anggota.nama,
    email: anggota.email,
    peran: anggota.peran as PeranAnggota,
    departemenId: anggota.departemen_id,
    departemenNama,
    modeDemo: false,
  };
}

/**
 * Memastikan halaman hanya dapat diakses oleh pengguna yang sudah login.
 */
export async function wajibLogin(): Promise<SesiPengguna> {
  const sesi = await ambilSesiPengguna();
  if (!sesi) {
    redirect("/login");
  }
  return sesi;
}
