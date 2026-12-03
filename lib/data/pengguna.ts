import crypto from "node:crypto";
import { cariAkunDemoDenganEmail, type SesiPengguna } from "@/lib/auth/skema";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseAdmin } from "@/lib/supabase/admin";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type { Anggota, Departemen, PeranAnggota } from "@/lib/types/database";
import {
  editPenggunaSkema,
  KATA_SANDI_DEFAULT_BARU,
  tambahPenggunaSkema,
  ubahKataSandiSkema,
  type InputEditPengguna,
  type InputTambahPengguna,
  type InputUbahKataSandi,
} from "@/lib/validators/pengguna";
import { bacaPreviewDatabase, simpanPreviewDatabase } from "./preview-store";

export interface AnggotaDenganDepartemen extends Anggota {
  departemenNama: string | null;
}

export interface DataManajemenPengguna {
  daftarAnggota: AnggotaDenganDepartemen[];
  daftarDepartemen: Departemen[];
}

export type HasilAksiPengguna =
  | { sukses: true; pesan: string }
  | { sukses: false; pesan: string };

function normalkanDepartemen(
  peran: PeranAnggota,
  departemenId: string | null | undefined,
): string | null {
  if (peran !== "koordinator_departemen") return null;
  const bersih = (departemenId ?? "").trim();
  return bersih || null;
}

export function ambilKataSandiPreviewAkun(
  db: ReturnType<typeof bacaPreviewDatabase>,
  email: string,
): string {
  const normal = email.trim().toLowerCase();
  const tersimpan = db.kata_sandi_demo?.[normal];
  if (tersimpan) return tersimpan;
  return cariAkunDemoDenganEmail(normal) ? "demo1234" : KATA_SANDI_DEFAULT_BARU;
}

export async function ambilDaftarPengguna(
  sesi: SesiPengguna,
): Promise<DataManajemenPengguna | null> {
  if (sesi.peran !== "admin") return null;

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const petaDept = new Map(db.departemen.map((d) => [d.id, d.nama]));
    const daftarAnggota: AnggotaDenganDepartemen[] = [...db.anggota]
      .sort((a, b) => {
        if (a.aktif !== b.aktif) return a.aktif ? -1 : 1;
        return a.nama.localeCompare(b.nama, "id");
      })
      .map((a) => ({
        ...a,
        departemenNama: a.departemen_id
          ? (petaDept.get(a.departemen_id) ?? null)
          : null,
      }));

    return {
      daftarAnggota,
      daftarDepartemen: [...db.departemen].sort((a, b) =>
        a.nama.localeCompare(b.nama, "id"),
      ),
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const [{ data: anggotaRows }, { data: deptRows }] = await Promise.all([
    supabase
      .from("anggota")
      .select("*, departemen:departemen_id(nama)")
      .order("aktif", { ascending: false })
      .order("nama", { ascending: true }),
    supabase.from("departemen").select("*").order("nama", { ascending: true }),
  ]);

  const daftarAnggota: AnggotaDenganDepartemen[] = (anggotaRows ?? []).map(
    (row) => {
      const rel = row.departemen as unknown as
        | { nama: string }
        | { nama: string }[]
        | null;
      const departemenNama = Array.isArray(rel)
        ? (rel[0]?.nama ?? null)
        : (rel?.nama ?? null);
      return {
        id: row.id as string,
        auth_user_id: (row.auth_user_id as string | null) ?? null,
        departemen_id: (row.departemen_id as string | null) ?? null,
        nama: row.nama as string,
        nim: (row.nim as string | null) ?? null,
        email: row.email as string,
        no_hp: (row.no_hp as string | null) ?? null,
        prodi: (row.prodi as string | null) ?? null,
        peran: row.peran as PeranAnggota,
        aktif: Boolean(row.aktif),
        departemenNama,
      };
    },
  );

  return {
    daftarAnggota,
    daftarDepartemen: (deptRows ?? []) as Departemen[],
  };
}

export async function tambahPenggunaAdmin(
  sesi: SesiPengguna,
  input: InputTambahPengguna,
): Promise<HasilAksiPengguna> {
  if (sesi.peran !== "admin") {
    return {
      sukses: false,
      pesan: "Hanya admin yang dapat menambahkan pengguna baru.",
    };
  }

  const parsed = tambahPenggunaSkema.safeParse(input);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid.",
    };
  }

  const data = parsed.data;
  const departemenId = normalkanDepartemen(data.peran, data.departemen_id);

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    if (
      db.anggota.some(
        (a) => a.email.trim().toLowerCase() === data.email,
      )
    ) {
      return {
        sukses: false,
        pesan: "Email sudah terdaftar pada sistem.",
      };
    }

    if (
      departemenId &&
      !db.departemen.some((d) => d.id === departemenId)
    ) {
      return {
        sukses: false,
        pesan: "Departemen yang dipilih tidak ditemukan.",
      };
    }

    db.anggota.push({
      id: crypto.randomUUID(),
      auth_user_id: null,
      departemen_id: departemenId,
      nama: data.nama,
      nim: data.nim || null,
      email: data.email,
      no_hp: data.no_hp || null,
      prodi: data.prodi || null,
      peran: data.peran,
      aktif: true,
    });

    db.kata_sandi_demo = {
      ...(db.kata_sandi_demo ?? {}),
      [data.email]: KATA_SANDI_DEFAULT_BARU,
    };
    simpanPreviewDatabase(db);

    return {
      sukses: true,
      pesan: `Akun ${data.nama} berhasil dibuat dengan kata sandi awal "${KATA_SANDI_DEFAULT_BARU}".`,
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const { data: duplikat } = await supabase
    .from("anggota")
    .select("id")
    .ilike("email", data.email)
    .maybeSingle();

  if (duplikat) {
    return { sukses: false, pesan: "Email sudah terdaftar pada sistem." };
  }

  const supabaseAdmin = buatKlienSupabaseAdmin();
  const { data: authBaru, error: errAuth } =
    await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: KATA_SANDI_DEFAULT_BARU,
      email_confirm: true,
      user_metadata: { nama: data.nama },
    });

  if (errAuth || !authBaru.user) {
    return {
      sukses: false,
      pesan: errAuth?.message ?? "Gagal membuat akun autentikasi pengguna.",
    };
  }

  const { error: errInsert } = await supabaseAdmin.from("anggota").insert({
    auth_user_id: authBaru.user.id,
    departemen_id: departemenId,
    nama: data.nama,
    nim: data.nim || null,
    email: data.email,
    no_hp: data.no_hp || null,
    prodi: data.prodi || null,
    peran: data.peran,
    aktif: true,
  });

  if (errInsert) {
    await supabaseAdmin.auth.admin.deleteUser(authBaru.user.id);
    return {
      sukses: false,
      pesan: "Gagal menyimpan profil anggota baru.",
    };
  }

  return {
    sukses: true,
    pesan: `Akun ${data.nama} berhasil dibuat dengan kata sandi awal "${KATA_SANDI_DEFAULT_BARU}".`,
  };
}

export async function perbaruiPenggunaAdmin(
  sesi: SesiPengguna,
  input: InputEditPengguna,
): Promise<HasilAksiPengguna> {
  if (sesi.peran !== "admin") {
    return {
      sukses: false,
      pesan: "Hanya admin yang dapat mengubah data pengguna.",
    };
  }

  const parsed = editPenggunaSkema.safeParse(input);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data pembaruan tidak valid.",
    };
  }

  const data = parsed.data;
  const departemenId = normalkanDepartemen(data.peran, data.departemen_id);

  if (data.id === sesi.anggotaId && data.peran !== "admin") {
    return {
      sukses: false,
      pesan: "Anda tidak dapat mengubah peran akun admin yang sedang dipakai.",
    };
  }

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const target = db.anggota.find((a) => a.id === data.id);
    if (!target) {
      return { sukses: false, pesan: "Pengguna tidak ditemukan." };
    }

    target.nama = data.nama;
    target.nim = data.nim || null;
    target.prodi = data.prodi || null;
    target.no_hp = data.no_hp || null;
    target.peran = data.peran;
    target.departemen_id = departemenId;
    simpanPreviewDatabase(db);

    return {
      sukses: true,
      pesan: `Data pengguna ${data.nama} berhasil diperbarui.`,
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const { error } = await supabase
    .from("anggota")
    .update({
      nama: data.nama,
      nim: data.nim || null,
      prodi: data.prodi || null,
      no_hp: data.no_hp || null,
      peran: data.peran,
      departemen_id: departemenId,
    })
    .eq("id", data.id);

  if (error) {
    return { sukses: false, pesan: "Gagal memperbarui data pengguna." };
  }

  return {
    sukses: true,
    pesan: `Data pengguna ${data.nama} berhasil diperbarui.`,
  };
}

export async function ubahStatusAktifPenggunaAdmin(
  sesi: SesiPengguna,
  anggotaId: string,
  aktif: boolean,
): Promise<HasilAksiPengguna> {
  if (sesi.peran !== "admin") {
    return {
      sukses: false,
      pesan: "Hanya admin yang dapat mengubah status akun.",
    };
  }

  if (anggotaId === sesi.anggotaId && !aktif) {
    return {
      sukses: false,
      pesan: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
    };
  }

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const target = db.anggota.find((a) => a.id === anggotaId);
    if (!target) {
      return { sukses: false, pesan: "Pengguna tidak ditemukan." };
    }
    target.aktif = aktif;
    simpanPreviewDatabase(db);

    return {
      sukses: true,
      pesan: aktif
        ? `Akun ${target.nama} berhasil diaktifkan kembali.`
        : `Akun ${target.nama} berhasil dinonaktifkan.`,
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const { data: target, error } = await supabase
    .from("anggota")
    .update({ aktif })
    .eq("id", anggotaId)
    .select("nama, auth_user_id")
    .maybeSingle();

  if (error || !target) {
    return { sukses: false, pesan: "Gagal mengubah status pengguna." };
  }

  if (target.auth_user_id) {
    try {
      const supabaseAdmin = buatKlienSupabaseAdmin();
      await supabaseAdmin.auth.admin.updateUserById(
        target.auth_user_id as string,
        { ban_duration: aktif ? "none" : "876000h" },
      );
    } catch {
      // Tetap lanjut karena kolom anggota.aktif sudah diperbarui dan dicek saat login/RLS
    }
  }

  return {
    sukses: true,
    pesan: aktif
      ? `Akun ${target.nama as string} berhasil diaktifkan kembali.`
      : `Akun ${target.nama as string} berhasil dinonaktifkan.`,
  };
}

export async function ubahKataSandiSendiri(
  sesi: SesiPengguna,
  input: InputUbahKataSandi,
): Promise<HasilAksiPengguna> {
  const parsed = ubahKataSandiSkema.safeParse(input);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data kata sandi tidak valid.",
    };
  }

  const { kataSandiLama, kataSandiBaru } = parsed.data;

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const normal = sesi.email.trim().toLowerCase();
    const sandiSaatIni = ambilKataSandiPreviewAkun(db, normal);

    if (kataSandiLama !== sandiSaatIni) {
      return {
        sukses: false,
        pesan: "Kata sandi saat ini tidak sesuai.",
      };
    }

    db.kata_sandi_demo = {
      ...(db.kata_sandi_demo ?? {}),
      [normal]: kataSandiBaru,
    };
    simpanPreviewDatabase(db);

    return {
      sukses: true,
      pesan: "Kata sandi berhasil diperbarui. Gunakan kata sandi baru pada login berikutnya.",
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const { error: errVerifikasi } = await supabase.auth.signInWithPassword({
    email: sesi.email,
    password: kataSandiLama,
  });

  if (errVerifikasi) {
    return {
      sukses: false,
      pesan: "Kata sandi saat ini tidak sesuai.",
    };
  }

  const { error: errUpdate } = await supabase.auth.updateUser({
    password: kataSandiBaru,
  });

  if (errUpdate) {
    return {
      sukses: false,
      pesan: "Gagal memperbarui kata sandi. Silakan coba lagi.",
    };
  }

  return {
    sukses: true,
    pesan: "Kata sandi Anda berhasil diperbarui.",
  };
}
