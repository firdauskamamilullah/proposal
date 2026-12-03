"use server";

import { revalidatePath } from "next/cache";
import { wajibLogin } from "@/lib/auth/sesi";
import {
  perbaruiPenggunaAdmin,
  tambahPenggunaAdmin,
  ubahKataSandiSendiri,
  ubahStatusAktifPenggunaAdmin,
  type HasilAksiPengguna,
} from "@/lib/data/pengguna";
import type {
  InputEditPengguna,
  InputTambahPengguna,
  InputUbahKataSandi,
} from "@/lib/validators/pengguna";

export async function aksiTambahPengguna(
  input: InputTambahPengguna,
): Promise<HasilAksiPengguna> {
  const sesi = await wajibLogin();
  const hasil = await tambahPenggunaAdmin(sesi, input);
  if (hasil.sukses) {
    revalidatePath("/admin/pengguna");
  }
  return hasil;
}

export async function aksiEditPengguna(
  input: InputEditPengguna,
): Promise<HasilAksiPengguna> {
  const sesi = await wajibLogin();
  const hasil = await perbaruiPenggunaAdmin(sesi, input);
  if (hasil.sukses) {
    revalidatePath("/admin/pengguna");
    revalidatePath("/dashboard");
  }
  return hasil;
}

export async function aksiUbahStatusPengguna(
  anggotaId: string,
  aktif: boolean,
): Promise<HasilAksiPengguna> {
  const sesi = await wajibLogin();
  const hasil = await ubahStatusAktifPenggunaAdmin(sesi, anggotaId, aktif);
  if (hasil.sukses) {
    revalidatePath("/admin/pengguna");
  }
  return hasil;
}

export async function aksiUbahKataSandi(
  input: InputUbahKataSandi,
): Promise<HasilAksiPengguna> {
  const sesi = await wajibLogin();
  return ubahKataSandiSendiri(sesi, input);
}
