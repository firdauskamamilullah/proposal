import { z } from "zod";
import { isiDokumenSkema, kegiatanSkema } from "@/lib/validators/skema";

export const tahap1Skema = kegiatanSkema;

export const barisPenandatanganSkema = z.object({
  id: z.string(),
  jabatan: z.string().trim().min(1, "Jabatan penandatangan wajib diisi."),
  nama: z.string().trim().min(1, "Nama penandatangan wajib diisi."),
  identitas: z.string().trim().default(""),
  wajib: z.boolean(),
  diganti_manual: z.boolean(),
  urutan: z.number().int().nonnegative(),
});

export const tahap2Skema = z.object({
  ketua_pelaksana_id: z
    .string()
    .uuid("Pilih Ketua Pelaksana dari daftar anggota."),
  sertakan_dekan: z.boolean().default(false),
  penandatangan: z
    .array(barisPenandatanganSkema)
    .min(1, "Minimal harus ada satu penandatangan."),
});

export const tahap3Skema = isiDokumenSkema.extend({
  target_peserta: z
    .number()
    .int("Perkiraan jumlah peserta harus bilangan bulat.")
    .nonnegative("Perkiraan jumlah peserta tidak boleh negatif."),
});

export const barisPelaksanaanSkema = z.object({
  id: z.string(),
  tanggal: z.string().min(1, "Tanggal pelaksanaan wajib diisi."),
  jam_mulai: z.string().min(1, "Jam mulai wajib diisi."),
  jam_selesai: z.string().min(1, "Jam selesai wajib diisi."),
  tempat: z.string().trim().min(1, "Tempat atau tautan wajib diisi."),
});

export const tahap4Skema = z.object({
  jadwal_pelaksanaan: z
    .array(barisPelaksanaanSkema)
    .min(1, "Minimal harus ada satu waktu pelaksanaan."),
});

export const barisPanitiaSkema = z.object({
  id: z.string(),
  anggota_id: z.string().nullable(),
  nama: z.string().trim().min(1, "Nama panitia wajib diisi."),
  identitas: z.string().trim().default(""),
  prodi: z.string().trim().default(""),
  kelompok: z.enum(["pimpinan", "steering", "inti", "sie"]),
  sie: z.string().trim().nullable(),
  jabatan: z.string().trim().min(1, "Jabatan panitia wajib diisi."),
  urutan: z.number().int().nonnegative(),
  dapat_sertifikat: z.boolean().default(true),
});

export const tahap5Skema = z.object({
  panitia: z.array(barisPanitiaSkema),
});

export type InputTahap1 = z.infer<typeof tahap1Skema>;
export type InputTahap2 = z.infer<typeof tahap2Skema>;
export type InputTahap3 = z.infer<typeof tahap3Skema>;
export type InputTahap4 = z.infer<typeof tahap4Skema>;
export type InputTahap5 = z.infer<typeof tahap5Skema>;
