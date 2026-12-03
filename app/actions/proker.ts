"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibLogin } from "@/lib/auth/sesi";
import { buatProkerBaru } from "@/lib/data/proker";

export interface HasilBuatProker {
  sukses: boolean;
  pesan: string;
}

export async function aksiBuatProker(
  _prevState: HasilBuatProker | null,
  formData: FormData,
): Promise<HasilBuatProker> {
  const sesi = await wajibLogin();

  const kerjaSama = formData.get("kerja_sama") === "ya";
  const mitraMentah = String(formData.get("mitra_id") ?? "").trim();
  const pesertaMentah = Number(formData.get("target_peserta") ?? 0);

  const hasil = await buatProkerBaru(sesi, {
    nama: formData.get("nama"),
    tema: formData.get("tema"),
    jenis: formData.get("jenis"),
    kerja_sama: kerjaSama,
    mitra_id: kerjaSama && mitraMentah ? mitraMentah : null,
    target_peserta: Number.isFinite(pesertaMentah) ? pesertaMentah : 0,
    periode: String(formData.get("periode") ?? "2026/2027"),
  });

  if (!hasil.sukses) {
    return { sukses: false, pesan: hasil.pesan };
  }

  revalidatePath("/dashboard");
  redirect(`/proker/${hasil.kegiatanId}/wizard`);
}
