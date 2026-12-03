"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  cariAkunDemoDenganEmail,
  loginSkema,
  lupaPasswordSkema,
  NAMA_COOKIE_DEMO,
  ruteBerandaUntukPeran,
} from "@/lib/auth/skema";
import { ambilKataSandiPreviewAkun } from "@/lib/data/pengguna";
import { bacaPreviewDatabase } from "@/lib/data/preview-store";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type { PeranAnggota } from "@/lib/types/database";

export interface HasilAksiAuth {
  sukses: boolean;
  pesan: string;
}

export async function aksiLogin(
  _prevState: HasilAksiAuth | null,
  formData: FormData,
): Promise<HasilAksiAuth> {
  const parsed = loginSkema.safeParse({
    email: formData.get("email"),
    kataSandi: formData.get("kataSandi"),
  });

  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data masuk tidak valid.",
    };
  }

  const { email, kataSandi } = parsed.data;

  if (!apakahSupabaseTerkonfigurasi()) {
    if (process.env.NODE_ENV === "production") {
      return {
        sukses: false,
        pesan: "Server autentikasi belum dikonfigurasi.",
      };
    }

    const normal = email.trim().toLowerCase();
    const db = bacaPreviewDatabase();
    const anggotaPreview = db.anggota.find(
      (a) => a.email.trim().toLowerCase() === normal,
    );

    if (anggotaPreview) {
      if (!anggotaPreview.aktif) {
        return {
          sukses: false,
          pesan: "Akun sedang dinonaktifkan oleh admin.",
        };
      }
      const sandiBenar = ambilKataSandiPreviewAkun(db, normal);
      if (kataSandi !== sandiBenar) {
        return {
          sukses: false,
          pesan: "Email atau kata sandi salah. Silakan periksa kembali.",
        };
      }

      const cookieStore = await cookies();
      cookieStore.set(NAMA_COOKIE_DEMO, anggotaPreview.email, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      redirect(ruteBerandaUntukPeran(anggotaPreview.peran));
    }

    const akunDemo = cariAkunDemoDenganEmail(email);
    if (!akunDemo) {
      return {
        sukses: false,
        pesan: "Email tidak ditemukan. Hubungi admin HIMTEKBI bila belum memiliki akun.",
      };
    }

    const cookieStore = await cookies();
    cookieStore.set(NAMA_COOKIE_DEMO, akunDemo.email, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    redirect(ruteBerandaUntukPeran(akunDemo.peran));
  }

  const supabase = await buatKlienSupabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: kataSandi,
  });

  if (error || !data.user) {
    return {
      sukses: false,
      pesan: "Email atau kata sandi salah. Silakan periksa kembali.",
    };
  }

  const { data: anggota } = await supabase
    .from("anggota")
    .select("peran, aktif")
    .eq("auth_user_id", data.user.id)
    .maybeSingle();

  if (!anggota || !anggota.aktif) {
    await supabase.auth.signOut();
    return {
      sukses: false,
      pesan: "Akun belum terdaftar atau sedang dinonaktifkan oleh admin.",
    };
  }

  redirect(ruteBerandaUntukPeran(anggota.peran as PeranAnggota));
}

export async function aksiLupaPassword(
  _prevState: HasilAksiAuth | null,
  formData: FormData,
): Promise<HasilAksiAuth> {
  const parsed = lupaPasswordSkema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Email tidak valid.",
    };
  }

  if (!apakahSupabaseTerkonfigurasi()) {
    return {
      sukses: true,
      pesan:
        "Mode pratinjau lokal aktif: tautan atur ulang kata sandi hanya dikirim melalui email bila proyek Supabase sudah dihubungkan di .env.local.",
    };
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const supabase = await buatKlienSupabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${baseUrl}/login`,
  });

  if (error) {
    return {
      sukses: false,
      pesan: "Gagal mengirim email pengaturan ulang kata sandi. Coba beberapa saat lagi.",
    };
  }

  return {
    sukses: true,
    pesan: "Jika email terdaftar, tautan untuk mengatur ulang kata sandi telah dikirim ke kotak masuk Anda.",
  };
}

export async function aksiLogout(): Promise<void> {
  if (!apakahSupabaseTerkonfigurasi()) {
    const cookieStore = await cookies();
    cookieStore.delete(NAMA_COOKIE_DEMO);
    redirect("/login");
  }

  const supabase = await buatKlienSupabaseServer();
  await supabase.auth.signOut();
  redirect("/login");
}
