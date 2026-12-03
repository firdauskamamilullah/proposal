"use server";

import { revalidatePath } from "next/cache";
import { wajibLogin } from "@/lib/auth/sesi";
import {
  balasKomentarProposal,
  jalankanSimulasiBph,
  tandaiKomentarSelesai,
  tandaiNotifikasiDibaca,
} from "@/lib/data/detail";

export async function aksiBalasKomentar(
  kegiatanId: string,
  payload: { dokumenId: string; indukId: string; isi: string },
) {
  const sesi = await wajibLogin();
  const res = await balasKomentarProposal(sesi, payload);
  if (res.sukses) {
    revalidatePath(`/proker/${kegiatanId}`);
  }
  return res;
}

export async function aksiTandaiKomentar(
  kegiatanId: string,
  komentarId: string,
  selesai: boolean,
) {
  const sesi = await wajibLogin();
  const res = await tandaiKomentarSelesai(sesi, komentarId, selesai);
  if (res.sukses) {
    revalidatePath(`/proker/${kegiatanId}`);
    revalidatePath("/dashboard");
  }
  return res;
}

export async function aksiTandaiNotifikasiDibaca(notifikasiId?: string) {
  const sesi = await wajibLogin();
  await tandaiNotifikasiDibaca(sesi, notifikasiId);
  revalidatePath("/dashboard");
}

export async function aksiSimulasiBph(payload: unknown) {
  await wajibLogin();
  const res = await jalankanSimulasiBph(payload);
  if (res.sukses) {
    revalidatePath("/dashboard");
    revalidatePath("/dev/simulasi");
  }
  return res;
}
